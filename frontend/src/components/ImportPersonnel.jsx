import React, { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { FileText, FileSpreadsheet, X, AlertCircle, CheckCircle, Upload, Users } from 'lucide-react';
import { useMutation, gql } from '@apollo/client';
import * as XLSX from 'xlsx';
import { pdfjs } from 'react-pdf';
import { ToastContainer, toast } from 'react-toastify'

pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

const IMPORT_PERSONNEL = gql`
  mutation importPersonnel($personnel: [PersonnelInput!]!) {
    importPersonnel(personnel: $personnel) {
      success
      message
      personnel {
        idUser 
        matricule
        nom
        email
        poste
        lieu
        numeroFlotte
        dateEmbauche
      }
    }
  }
`;

const ImportPersonnel = ({ isModalOpen, onClose, onImportComplete }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadStatus, setUploadStatus] = useState({ status: '', message: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [personnelCount, setPersonnelCount] = useState(0);
  const [previewData, setPreviewData] = useState(null);
  const [incompatibleFileNotification, setIncompatibleFileNotification] = useState(false);

  const [importPersonnel] = useMutation(IMPORT_PERSONNEL, {
    onCompleted: (data) => {
      const { success, message } = data.importPersonnel;
      setUploadStatus({
        status: success ? 'success' : 'error',
        message: message
      });

      if (success) {
        setSelectedFile(null);
        setPersonnelCount(0);
        setPreviewData(null);
        setIncompatibleFileNotification(false);
        onImportComplete?.();
      }
    },
    onError: (error) => {
      console.error('Error during import:', error);
      setUploadStatus({
        status: 'error',
        message: `Error during import: ${error.message}`
      });
    }
  });

  const convertDateToISO = (date) => {
    const d = new Date(date);
    return d instanceof Date && !isNaN(d) ? d.toISOString().split('T')[0] : null;
  };

  const parsePersonnelData = (data) => {
    return data.map(p => ({
      matricule: p.matricule,
      nom: p.nom,
      email: p.email,
      poste: p.poste,
      lieu: p.lieu || '',
      dateEmbauche: convertDateToISO(p.dateEmbauche) || null,
      numeroFlotte: String(p.numeroFlotte),
      NomDep: p.NomDep || null,
    }));
  };

  const analyzeExcelFile = (file) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const personnels = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

        if (!personnels.length) {
          throw new Error("The Excel file is empty or malformed.");
        }

        const convertDateToISO = (date) => {
          if (!date) return null;
          const parsedDate = new Date(date);
          if (isNaN(parsedDate.getTime())) {
            return null;
          }
          return parsedDate.toISOString().split('T')[0];
        };

        const validPersonnels = personnels.map((p, index) => {
          if (!p['Matricule'] || !p['Nom/Prénom(s)'] || !p['Poste de travail'] || !p['Adresse Mail']) {
            throw new Error(`Missing required fields in row ${index + 1}: Matricule, Nom/Prénom(s), Poste de travail, or Adresse Mail.`);
          }

          return {
            matricule: p['Matricule'],
            nom: p['Nom/Prénom(s)'],
            email: p['Adresse Mail'],
            poste: p['Poste de travail'],
            lieu: p['Lieu de travail'] || '',
            dateEmbauche: convertDateToISO(p['Date d\'embauche']),
            numeroFlotte: p['Numero Flotte'] || '',
            NomDep: p['Département'] || null,
            est_personnel: true,
            est_stock_IT: false,
            est_bureau: false,
          };
        });

        setPersonnelCount(validPersonnels.length);
        setPreviewData({ type: 'excel', data: validPersonnels });
        setUploadStatus({ status: '', message: '' });
        setIncompatibleFileNotification(false);
      } catch (error) {
        setUploadStatus({
          status: 'error',
          message: `Error analyzing Excel file: ${error.message}`
        });
        setIncompatibleFileNotification(true);
      }
    };

    reader.readAsArrayBuffer(file);
  };

  const analyzePDFFile = async (file) => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
      const personnels = [];

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const text = textContent.items.map(item => item.str).join(' ');

        const lines = text.split('\n');
        lines.forEach(line => {
          const match = line.match(/^(\w+)\s+(\w+)\s+(\w+@\w+\.\w+)\s+(\w+)\s+(\d{4}-\d{2}-\d{2})\s+(\w+)$/);
          if (match) {
            const [_, matricule, nom, email, poste, dateEmbauche, departement] = match;
            personnels.push({ matricule, nom, email, poste, dateEmbauche, departement });
          }
        });
      }

      if (personnels.length === 0) {
        throw new Error("No personnel data found in PDF.");
      }

      setPersonnelCount(personnels.length);
      setPreviewData({ type: 'pdf', data: personnels });
      setIncompatibleFileNotification(false);
    } catch (error) {
      setUploadStatus({
        status: 'error',
        message: `Error analyzing PDF file: ${error.message}`
      });
      setIncompatibleFileNotification(true);
    }
  };

  const handleImport = async () => {
    if (!previewData?.data?.length) {
      toast.error("Aucune donnée à importer.");
      return;
    }

    try {
      const personnelData = parsePersonnelData(previewData.data);
      const result = await importPersonnel({
        variables: {
          personnel: personnelData
        }
      });

      // Vérifier le résultat de la mutation
      if (result.data?.importPersonnel?.success) {
        toast.success(result.data.importPersonnel.message || "Importation réussie !");
        setSelectedFile(null);
        setPersonnelCount(0);
        setPreviewData(null);
        setIncompatibleFileNotification(false);
        onImportComplete?.();
      } else {
        toast.error(result.data?.importPersonnel?.message || "Échec de l'importation.");
      }
    } catch (error) {
      console.error('Erreur lors de l\'importation:', error);
      toast.error(error.message || "Une erreur s'est produite lors de l'importation.");
    }
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragActive(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      const fileType = file.type;
      if (fileType === 'application/pdf') {
        setSelectedFile(file);
        analyzePDFFile(file);
        setUploadStatus({ status: '', message: '' });
      } else if (fileType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        fileType === 'application/vnd.ms-excel') {
        setSelectedFile(file);
        analyzeExcelFile(file);
        setUploadStatus({ status: '', message: '' });
      } else {
        setUploadStatus({
          status: 'error',
          message: 'Unsupported file format. Use PDF or Excel.'
        });
        setIncompatibleFileNotification(true);
      }
    }
  }, []);

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileType = file.type;
      if (fileType === 'application/pdf') {
        setSelectedFile(file);
        analyzePDFFile(file);
        setUploadStatus({ status: '', message: '' });
      } else if (fileType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        fileType === 'application/vnd.ms-excel') {
        setSelectedFile(file);
        analyzeExcelFile(file);
        setUploadStatus({ status: '', message: '' });
      } else {
        setUploadStatus({
          status: 'error',
          message: 'Unsupported file format. Use PDF or Excel.'
        });
        setIncompatibleFileNotification(true);
      }
    }
  };

  if (!isModalOpen) return null;

  return (
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      className="fixed inset-0 transition-opacity z-[50] flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm"
    >
      <div className="bg-white border-4 border-dashed border-[#4B8B32] rounded-xl p-8 max-w-2xl w-full">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl text-[#4B8B32] font-bold">Importer des personnels</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-red-700"
          >
            <X className="w-8 h-8" />
          </button>
        </div>

        <div
          className={`border-2 border-dashed rounded-lg p-8 ${dragActive ? 'border-green-500 bg-green-50' : 'border-[#4B8B32]'}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
        >
          <div className="text-center">
            <input
              type="file"
              accept=".pdf,.xlsx,.xls"
              onChange={handleFileInput}
              className="hidden"
              id="file-upload"
            />
            <label
              htmlFor="file-upload"
              className="cursor-pointer flex flex-col items-center"
            >
              <div className="flex space-x-4 mb-4">
                <FileText className="w-12 h-12 text-gray-400" />
                <FileSpreadsheet className="w-12 h-12 text-gray-400" />
              </div>
              <p className="text-lg font-medium mb-2">
                {selectedFile
                  ? `Selected file: ${selectedFile.name}`
                  : 'Faites glisser et déposez vos fichiers ici ou cliquez pour sélectionner'}
              </p>
              <p className="text-sm text-gray-500">
                Formats acceptés : PDF, Excel (xlsx, xls)
              </p>
            </label>
          </div>
        </div>

        {selectedFile && personnelCount > 0 && (
          <div className="mt-4 p-4 bg-blue-50 rounded-lg flex items-center justify-between">
            <div className="flex items-center">
              <Users className="w-5 h-5 text-green-500 mr-2" />
              <span className="text-green-700 font-semibold">
                {personnelCount} personnel{personnelCount > 1 ? 's' : ''}  détectés
              </span>
            </div>
            <button
              onClick={handleImport}
              className="flex items-center bg-[#4B8B32] text-white px-6 py-2 rounded-lg hover:bg-green-600 transition-colors shadow hover:shadow-lg"
            >
              <Upload className="w-5 h-5 mr-2" />
              Importer
            </button>
          </div>
        )}

        {incompatibleFileNotification && (
          <div className="mt-4 p-4 bg-red-100 rounded-lg flex items-center">
            <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            <span className="text-red-700">
              Veuillez choisir un autre fichier, les données du fichier actuel ne sont pas compatibles.
            </span>
          </div>
        )}

        {uploadStatus.status && (
          <div className={`mt-4 p-4 rounded-lg flex items-center ${uploadStatus.status === 'success' ? 'bg-green-100' : 'bg-red-100'}`}>
            {uploadStatus.status === 'success' ? (
              <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
            )}
            <span className={uploadStatus.status === 'success' ? 'text-green-700' : 'text-red-700'}>
              {uploadStatus.message}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default ImportPersonnel;