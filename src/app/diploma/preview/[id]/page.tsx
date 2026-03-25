// src/app/diploma/preview/[id]/page.tsx
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { generateDiplomaSVG } from '@/lib/diploma-template'
import type { StudentDiplomaData } from '@/lib/crypto'

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function DiplomaPreviewPage({ params }: PageProps) {
  const { id } = await params

  // Récupérer le diplôme avec toutes les relations nécessaires
  const diploma = await prisma.diploma.findUnique({
    where: { id },
    include: {
      tenant: true,
      signatures: {
        include: {
          signatory: {
            include: {
              user: true,
            },
          },
        },
      },
    },
  })

  if (!diploma) {
    notFound()
  }

  // Construire l'objet StudentDiplomaData à partir des champs du modèle Prisma
  // Note : les champs du modèle Prisma ne correspondent pas exactement aux noms attendus par le template.
  // Nous devons mapper correctement.
  const student: StudentDiplomaData = {
    N: 1, // Numéro d'ordre, on peut mettre 1 par défaut ou utiliser un champ dédié si existant
    NOM: diploma.studentName,
    GENRE: (diploma.gender as 'M' | 'F') || 'M',
    MATRICULE: diploma.studentMatricule,
    DATE_NAIS: diploma.dateOfBirth?.toISOString().split('T')[0] || '',
    LIEU_NAIS: diploma.placeOfBirth || '',
    L1: diploma.noteL1 ?? undefined,
    L2: diploma.noteL2 ?? undefined,
    L3: diploma.noteL3 ?? undefined,
    M1: diploma.noteM1 ?? undefined,
    M2: diploma.noteM2 ?? undefined,
    D1: diploma.noteD1 ?? undefined,
    D2: diploma.noteD2 ?? undefined,
    D3: diploma.noteD3 ?? undefined,
    MOYENNE: diploma.average ?? undefined,
    MENTION: diploma.mention || 'Passable',
    MENTION_A_NTREE: diploma.entryMention || '',
    ENTREE: diploma.entryYear || new Date().getFullYear(),
    FILIERE: diploma.fieldOfStudy,
    SPECIALITE: diploma.specialization || '',
    OPTION: diploma.option || '',
    DATE_JURY: diploma.graduationDate?.toISOString().split('T')[0] || '',
    SESSION: diploma.session || '',
    ETABLISSEMENT: diploma.establishment || diploma.tenant.name,
    ETABLISSEMENT_A: diploma.establishmentOther || '',
    DIPLOME: diploma.degreeType,
    DIPLOME_A: diploma.degreeTypeOther || '',
  }

  // Préparer les signataires
  const signatories = diploma.signatures.map(sig => ({
    id: sig.signatory.id,
    name: sig.signatory.user?.name || 'Signataire',
    title: sig.signatory.title,
    signatureImage: sig.signatureData || sig.signatory.signatureImage,
    stampImage: sig.stampData || sig.signatory.stampImage,
    sealImage: sig.signatory.sealImage,
    order: sig.signatory.order,
  }))

  // URL de vérification (peut être générée à partir du hash ou du code)
  const verificationUrl = diploma.verificationUrl || 
    `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/verify/${diploma.verificationCode || diploma.id}`

  // Générer le SVG
  const svgContent = await generateDiplomaSVG({
    student,
    tenant: diploma.tenant,
    signatories,
    verificationUrl,
  })

  return (
    <div className="min-h-screen bg-gray-100 py-4 print:py-0 print:bg-white">
      <div className="max-w-6xl mx-auto px-2 print:px-0">
        <h1 className="text-2xl font-bold text-center mb-4 text-gray-800 print:hidden">
          Aperçu du diplôme
        </h1>
        
        <div
          className="w-full max-w-4xl mx-auto border border-gray-300 shadow-xl print:shadow-none"
          dangerouslySetInnerHTML={{ __html: svgContent }}
        />
        
        <div className="mt-6 text-center text-sm text-gray-500 print:hidden">
          <p className="font-semibold">Diplôme officiel - République du Cameroun</p>
          <p className="mt-1">Format A4 Paysage</p>
          <button
            onClick={() => window.print()}
            className="mt-4 px-6 py-3 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#2d5a8a] transition-colors"
          >
            Imprimer / PDF
          </button>
        </div>
      </div>
    </div>
  )
}