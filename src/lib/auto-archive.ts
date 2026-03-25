/**
 * Automatic Archive System for DiplomaSecure Pro
 * 
 * This module handles automatic archiving of academic years when they end.
 * Rules:
 * - Only ONE academic year can be "current" at a time
 * - When an academic year's end date passes, it should be automatically archived
 * - Archiving preserves all diploma data in a JSON format
 */

import { db } from '@/lib/db';
import crypto from 'crypto';

interface ArchiveResult {
  success: boolean;
  archived?: {
    id: string;
    yearName: string;
    diplomaCount: number;
  };
  error?: string;
}

/**
 * Check and archive expired academic years
 * This should be called periodically or on app startup
 */
export async function checkAndArchiveExpiredYears(): Promise<ArchiveResult[]> {
  const results: ArchiveResult[] = [];
  const now = new Date();
  
  try {
    // Find all current or active academic years that have ended
    const expiredYears = await db.academicYear.findMany({
      where: {
        OR: [
          { isCurrent: true },
          { isActive: true }
        ],
        endDate: { lt: now },
        isArchived: false
      },
      include: {
        tenant: true,
        diplomas: {
          include: {
            signatures: {
              include: {
                signatory: true
              }
            },
            classLevel: true
          }
        }
      }
    });
    
    console.log(`[Auto-Archive] Found ${expiredYears.length} expired academic year(s) to archive`);
    
    for (const year of expiredYears) {
      const result = await archiveAcademicYear(year);
      results.push(result);
    }
    
    return results;
  } catch (error) {
    console.error('[Auto-Archive] Error checking expired years:', error);
    return [{ success: false, error: String(error) }];
  }
}

/**
 * Archive a single academic year with all its data
 */
async function archiveAcademicYear(academicYear: any): Promise<ArchiveResult> {
  try {
    // Check if already archived
    const existingArchive = await db.archivedYear.findUnique({
      where: { academicYearId: academicYear.id }
    });
    
    if (existingArchive) {
      console.log(`[Auto-Archive] Year ${academicYear.name} already archived`);
      return { 
        success: true, 
        archived: { 
          id: existingArchive.id, 
          yearName: existingArchive.yearName, 
          diplomaCount: existingArchive.diplomaCount 
        } 
      };
    }
    
    // Prepare archive data
    const archiveData = {
      metadata: {
        exportedAt: new Date().toISOString(),
        exportedBy: 'SYSTEM_AUTO_ARCHIVE',
        system: 'DiplomaSecure Pro Enterprise',
      version: '2.0',
        autoArchived: true
      },
      academicYear: {
        id: academicYear.id,
        name: academicYear.name,
        startDate: academicYear.startDate,
        endDate: academicYear.endDate,
        tenant: {
          id: academicYear.tenant.id,
          name: academicYear.tenant.name,
          slug: academicYear.tenant.slug,
          type: academicYear.tenant.type
        }
      },
      statistics: {
        totalDiplomas: academicYear.diplomas.length,
        byStatus: {} as Record<string, number>,
        byDegreeType: {} as Record<string, number>,
        byMention: {} as Record<string, number>,
        byGender: { M: 0, F: 0 }
      },
      diplomas: academicYear.diplomas.map((diploma: any) => ({
        id: diploma.id,
        student: {
          matricule: diploma.studentMatricule,
          name: diploma.studentName,
          firstName: diploma.studentFirstName,
          lastName: diploma.studentLastName,
          gender: diploma.gender,
          dateOfBirth: diploma.dateOfBirth,
          placeOfBirth: diploma.placeOfBirth,
          nationality: diploma.nationality
        },
        academic: {
          degreeType: diploma.degreeType,
          degreeTypeOther: diploma.degreeTypeOther,
          fieldOfStudy: diploma.fieldOfStudy,
          specialization: diploma.specialization,
          option: diploma.option,
          establishment: diploma.establishment,
          classLevel: diploma.classLevel ? {
            id: diploma.classLevel.id,
            name: diploma.classLevel.name,
            code: diploma.classLevel.code
          } : null
        },
        results: {
          noteL1: diploma.noteL1,
          noteL2: diploma.noteL2,
          noteL3: diploma.noteL3,
          average: diploma.average,
          mention: diploma.mention,
          gpa: diploma.gpa
        },
        graduation: {
          date: diploma.graduationDate,
          session: diploma.session
        },
        security: {
          status: diploma.status,
          sealHash: diploma.sealHash,
          verificationCode: diploma.verificationCode,
          verificationUrl: diploma.verificationUrl,
          sealedAt: diploma.sealedAt
        },
        signatures: diploma.signatures.map((sig: any) => ({
          signatory: {
            id: sig.signatory.id,
            name: sig.signatory.name,
            title: sig.signatory.title
          },
          signedAt: sig.signedAt,
          isValid: sig.isValid
        }))
      }))
    };
    
    // Calculate statistics
    academicYear.diplomas.forEach((diploma: any) => {
      // By status
      archiveData.statistics.byStatus[diploma.status] = 
        (archiveData.statistics.byStatus[diploma.status] || 0) + 1;
      
      // By degree type
      archiveData.statistics.byDegreeType[diploma.degreeType] = 
        (archiveData.statistics.byDegreeType[diploma.degreeType] || 0) + 1;
      
      // By mention
      if (diploma.mention) {
        archiveData.statistics.byMention[diploma.mention] = 
          (archiveData.statistics.byMention[diploma.mention] || 0) + 1;
      }
      
      // By gender
      if (diploma.gender === 'M' || diploma.gender === 'F') {
        archiveData.statistics.byGender[diploma.gender]++;
      }
    });
    
    // Calculate checksum and size
    const jsonString = JSON.stringify(archiveData);
    const checksum = crypto.createHash('sha256').update(jsonString).digest('hex');
    const archiveSizeKb = Math.ceil(Buffer.byteLength(jsonString, 'utf8') / 1024);
    
    // Create archive in transaction
    const archive = await db.$transaction(async (tx) => {
      // Create archive record
      const newArchive = await tx.archivedYear.create({
        data: {
          academicYearId: academicYear.id,
          tenantId: academicYear.tenantId,
          yearName: academicYear.name,
          diplomaCount: academicYear.diplomas.length,
          signedCount: academicYear.diplomas.filter((d: any) => 
            d.status === 'SIGNED' || d.status === 'PUBLISHED'
          ).length,
          publishedCount: academicYear.diplomas.filter((d: any) => 
            d.status === 'PUBLISHED'
          ).length,
          archiveData,
          archiveSizeKb,
          checksum
        }
      });
      
      // Mark academic year as archived
      await tx.academicYear.update({
        where: { id: academicYear.id },
        data: {
          isArchived: true,
          archivedAt: new Date(),
          isActive: false,
          isCurrent: false
        }
      });
      
      // Create audit log
      await tx.auditLog.create({
        data: {
          tenantId: academicYear.tenantId,
          action: 'AUTO_ARCHIVE',
          entityType: 'ACADEMIC_YEAR',
          entityId: academicYear.id,
          details: {
            yearName: academicYear.name,
            diplomaCount: academicYear.diplomas.length,
            archiveId: newArchive.id,
            autoArchived: true,
            reason: 'Year end date passed'
          }
        }
      });
      
      return newArchive;
    });
    
    console.log(`[Auto-Archive] Successfully archived ${academicYear.name} with ${academicYear.diplomas.length} diplomas`);
    
    return {
      success: true,
      archived: {
        id: archive.id,
        yearName: archive.yearName,
        diplomaCount: archive.diplomaCount
      }
    };
  } catch (error) {
    console.error(`[Auto-Archive] Error archiving year ${academicYear.name}:`, error);
    return {
      success: false,
      error: String(error)
    };
  }
}

/**
 * Ensure only one academic year is current per tenant
 * Call this when setting a year as current
 */
export async function ensureSingleCurrentYear(tenantId: string, newCurrentYearId: string): Promise<void> {
  await db.academicYear.updateMany({
    where: {
      tenantId,
      isCurrent: true,
      id: { not: newCurrentYearId }
    },
    data: {
      isCurrent: false
    }
  });
}

/**
 * Get or create the current academic year for a tenant
 * Returns the current year or the most recent active year
 */
export async function getCurrentAcademicYear(tenantId: string) {
  // First, try to find the current year
  const currentYear = await db.academicYear.findFirst({
    where: {
      tenantId,
      isCurrent: true,
      isActive: true,
      isArchived: false
    },
    include: {
      _count: {
        select: { diplomas: true }
      }
    }
  });
  
  if (currentYear) {
    return currentYear;
  }
  
  // If no current year, find the most recent active year
  const recentYear = await db.academicYear.findFirst({
    where: {
      tenantId,
      isActive: true,
      isArchived: false
    },
    orderBy: {
      endDate: 'desc'
    },
    include: {
      _count: {
        select: { diplomas: true }
      }
    }
  });
  
  return recentYear;
}

/**
 * Check if archiving is needed and return status
 */
export async function getArchivingStatus() {
  const now = new Date();
  
  const yearsNeedingArchive = await db.academicYear.count({
    where: {
      OR: [
        { isCurrent: true },
        { isActive: true }
      ],
      endDate: { lt: now },
      isArchived: false
    }
  });
  
  const totalArchived = await db.archivedYear.count();
  
  const currentYears = await db.academicYear.count({
    where: {
      isCurrent: true,
      isArchived: false
    }
  });
  
  return {
    yearsNeedingArchive,
    totalArchived,
    currentYears,
    needsArchiving: yearsNeedingArchive > 0
  };
}

/**
 * Run archiving check on app startup or dashboard load
 * Returns the results of the archiving process
 */
export async function runArchivingCheck(): Promise<{
  checked: boolean;
  results?: ArchiveResult[];
  status?: Awaited<ReturnType<typeof getArchivingStatus>>;
}> {
  try {
    const status = await getArchivingStatus();
    
    if (status.needsArchiving) {
      console.log('[Auto-Archive] Running automatic archiving check...');
      const results = await checkAndArchiveExpiredYears();
      return { checked: true, results, status };
    }
    
    return { checked: true, status };
  } catch (error) {
    console.error('[Auto-Archive] Error running archiving check:', error);
    return { checked: false };
  }
}
