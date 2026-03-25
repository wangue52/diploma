# Corrections nécessaires pour page.tsx

## ✅ Corrections déjà effectuées dans les autres fichiers

1. **schema.prisma** - Ajout des champs Master/Doctorat ✓
2. **types/index.ts** - Interfaces mises à jour ✓
3. **api/diplomas/route.ts** - Routes GET/POST corrigées ✓
4. **api/diplomas/[id]/route.ts** - Route PUT corrigée ✓
5. **api/diplomas/import/route.ts** - Template dynamique selon degreeType ✓

## 🔧 Corrections à apporter dans page.tsx

### 1. État du formulaire diplôme (ligne ~200)

**Remplacer :**
```typescript
const [diplomaForm, setDiplomaForm] = useState<DiplomaFormData & { requiredSignatures?: number; selectedSignatoryIds?: string[] }>({
  studentMatricule: '', studentName: '', gender: '', dateOfBirth: '',
  placeOfBirth: '', nationality: 'Camerounaise', noteL1: undefined,
  noteL2: undefined, noteL3: undefined, average: undefined,
  entryMention: '', entryYear: undefined, degreeType: 'Master',
  // ...
})
```

**Par :**
```typescript
const [diplomaForm, setDiplomaForm] = useState<DiplomaFormData & { requiredSignatures?: number; selectedSignatoryIds?: string[] }>({
  studentMatricule: '', studentName: '', gender: '', dateOfBirth: '',
  placeOfBirth: '', nationality: 'Camerounaise',
  // Notes Licence
  noteL1: undefined, noteL2: undefined, noteL3: undefined,
  // Notes Master
  noteM1: undefined, noteM2: undefined,
  // Notes Doctorat
  noteD1: undefined, noteD2: undefined, noteD3: undefined,
  // Résultats
  average: undefined, entryMention: '', entryYear: undefined,
  degreeType: 'Licence', // Par défaut Licence
  degreeTypeOther: '', fieldOfStudy: '', specialization: '', option: '',
  establishment: '', establishmentOther: '', graduationDate: '',
  session: '', mention: '', gpa: undefined, credits: undefined,
  observations: '', notes: '', requiredSignatures: 2,
  selectedSignatoryIds: [],
})
```

### 2. Fonction resetDiplomaForm

**Ajouter les champs Master/Doctorat :**
```typescript
const resetDiplomaForm = () => {
  setDiplomaForm({
    studentMatricule: '', studentName: '', gender: '', dateOfBirth: '',
    placeOfBirth: '', nationality: 'Camerounaise',
    noteL1: undefined, noteL2: undefined, noteL3: undefined,
    noteM1: undefined, noteM2: undefined,
    noteD1: undefined, noteD2: undefined, noteD3: undefined,
    average: undefined, entryMention: '', entryYear: undefined,
    degreeType: 'Licence', degreeTypeOther: '', fieldOfStudy: '',
    specialization: '', option: '', establishment: '', establishmentOther: '',
    graduationDate: '', session: '', mention: '', gpa: undefined,
    credits: undefined, observations: '', notes: '',
    requiredSignatures: 2, selectedSignatoryIds: [],
  })
}
```

### 3. Modal diplôme - Affichage conditionnel des notes

**Dans le formulaire du modal 'diploma', remplacer la section des notes par :**

```typescript
{/* Notes selon le type de diplôme */}
{diplomaForm.degreeType === 'Licence' && (
  <>
    <div>
      <label className="block text-sm font-medium mb-1">Note L1</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteL1 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL1: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Note L2</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteL2 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL2: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Note L3</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteL3 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteL3: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
  </>
)}

{diplomaForm.degreeType === 'Master' && (
  <>
    <div>
      <label className="block text-sm font-medium mb-1">Note M1</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteM1 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteM1: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Note M2</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteM2 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteM2: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
  </>
)}

{diplomaForm.degreeType === 'Doctorat' && (
  <>
    <div>
      <label className="block text-sm font-medium mb-1">Note D1</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteD1 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD1: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Note D2</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteD2 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD2: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Note D3</label>
      <input
        type="number" step="0.01"
        value={diplomaForm.noteD3 ?? ''}
        onChange={(e) => setDiplomaForm({ ...diplomaForm, noteD3: e.target.value ? parseFloat(e.target.value) : undefined })}
        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
      />
    </div>
  </>
)}
```

### 4. Ajouter le champ observations

**Après les champs GPA et Credits, ajouter :**
```typescript
<div className="col-span-2">
  <label className="block text-sm font-medium mb-1">Observations</label>
  <textarea
    value={diplomaForm.observations || ''}
    onChange={(e) => setDiplomaForm({ ...diplomaForm, observations: e.target.value })}
    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
    rows={2}
  />
</div>
```

### 5. Fonction downloadTemplate - Ajouter paramètre degreeType

**Remplacer :**
```typescript
const downloadTemplate = async () => {
  try {
    const res = await fetch('/api/diplomas/import')
    // ...
  }
}
```

**Par :**
```typescript
const downloadTemplate = async (degreeType: string = 'Licence') => {
  try {
    const res = await fetch(`/api/diplomas/import?degreeType=${degreeType}`)
    if (res.ok) {
      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `template_${degreeType.toLowerCase()}_${new Date().toISOString().split('T')[0]}.xlsx`
      a.click()
      window.URL.revokeObjectURL(url)
    }
  } catch {
    showNotification('error', 'Erreur lors du téléchargement du template')
  }
}
```

### 6. Modal import - Sélection OBLIGATOIRE du type de diplôme

**⚠️ IMPORTANT : L'utilisateur DOIT sélectionner le type de diplôme AVANT d'importer le fichier Excel**

**Ajouter un état pour le type de diplôme d'import (ligne ~150) :**
```typescript
const [importDegreeType, setImportDegreeType] = useState<string>('Licence')
```

**Dans le modal 'import', REMPLACER tout le contenu par :**
```typescript
<div className="space-y-4">
  {/* Étape 1: Sélection du type de diplôme */}
  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
    <h3 className="font-semibold text-blue-900 mb-2">📋 Étape 1 : Sélectionnez le type de diplôme</h3>
    <select
      value={importDegreeType}
      onChange={(e) => setImportDegreeType(e.target.value)}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
    >
      <option value="Licence">Licence (L1, L2, L3)</option>
      <option value="Master">Master (M1, M2)</option>
      <option value="Doctorat">Doctorat (D1, D2, D3)</option>
    </select>
  </div>

  {/* Étape 2: Téléchargement du template */}
  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
    <h3 className="font-semibold text-green-900 mb-2">📥 Étape 2 : Téléchargez le template</h3>
    <button
      onClick={() => downloadTemplate(importDegreeType)}
      className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg hover:border-[#1e3a5f] hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
    >
      <Icons.Download />
      Télécharger le template {importDegreeType}
    </button>
  </div>

  {/* Étape 3: Import du fichier */}
  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
    <h3 className="font-semibold text-purple-900 mb-2">📤 Étape 3 : Importez votre fichier</h3>
    <input
      type="file"
      accept=".xlsx,.xls"
      onChange={(e) => {
        const file = e.target.files?.[0]
        if (file) handleImport(file, importDegreeType)
      }}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1e3a5f]"
    />
    <p className="text-xs text-gray-500 mt-2">
      ⚠️ Le fichier doit correspondre au type {importDegreeType} sélectionné
    </p>
  </div>
</div>
```

### 7. Fonction handleImport - Passer le degreeType

**Modifier la signature de handleImport pour accepter le degreeType :**
```typescript
const handleImport = async (file: File, degreeType: string) => {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('degreeType', degreeType) // Ajouter le type de diplôme
  
  try {
    const res = await fetch('/api/diplomas/import', {
      method: 'POST',
      body: formData,
    })
    // ... reste du code
  }
}
```

## 📝 Résumé des modifications

1. ✅ Ajouter noteM1, noteM2, noteD1, noteD2, noteD3 dans l'état
2. ✅ Ajouter observations dans l'état
3. ✅ Affichage conditionnel des champs de notes selon degreeType
4. ✅ Téléchargement de template dynamique selon le type
5. ✅ Mise à jour de resetDiplomaForm
6. ✅ **Sélection OBLIGATOIRE du type de diplôme avant import**
7. ✅ **Interface en 3 étapes pour guider l'utilisateur**

## 🚀 Prochaines étapes

1. Appliquer ces corrections dans page.tsx
2. Exécuter `npm run db:push` pour mettre à jour la base de données
3. Tester l'import Excel avec les 3 types de diplômes
4. Vérifier la création manuelle de diplômes avec les nouveaux champs
