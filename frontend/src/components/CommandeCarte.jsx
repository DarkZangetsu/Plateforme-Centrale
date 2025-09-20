import { useState } from 'react';
import { motion } from 'framer-motion';
import { PencilIcon, TrashIcon, PaperAirplaneIcon,CheckIcon  } from "@heroicons/react/24/outline";
import { ClipLoader } from 'react-spinners';
import {
  Card,
  CardHeader,
  CardContent,
  CardFooter
} from "@/components/ui/card";

const Carte = ({ commande, onEdit, onDelete, onDeliver }) => {
  const [rotateX, setRotateX] = useState(0);
  const [rotateY, setRotateY] = useState(0);

  const getImageUrl = (imagePath) => {
    if (!imagePath) return null;
    if (imagePath.startsWith('http')) return imagePath;
    return `http://localhost:8000/media/${imagePath}`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    try {
      return new Date(dateString).toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch (error) {
      console.error("Erreur de formatage de date:", error);
      return dateString;
    }
  };

  const handleMouseMove = (e) => {
    const { width, height, left, top } = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - left - width / 2;
    const y = e.clientY - top - height / 2;
    setRotateX((y / height) * -50);
    setRotateY((x / width) * 50);
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
  };

  if (!commande) {
    return (
      <div className="flex justify-center items-center">
        <ClipLoader color="#3498db" size={50} />
      </div>
    );
  }

  const { node } = commande;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="group"
    >
      <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl border-none">
        {/* Compact Header */}
        <CardHeader className="bg-gradient-to-r from-yellow-50 to-green-100 p-3">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold text-gray-800 truncate max-w-[70%]">
              {node.Materiel || 'Sans nom'}
            </h2>
            <span className="px-2 py-0.5 text-xs font-semibold uppercase rounded-full 
              bg-green-500 text-white group-hover:bg-green-600 transition-colors">
              {node.Groupe?.NomGrp || 'Groupe'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="p-3 space-y-3">
          {/* Compact Image Section */}
          <div
            className="relative mb-2"
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{ perspective: 1000 }}
          >
            {node.Image ? (
              <motion.img
                src={getImageUrl(node.Image)}
                className="w-full h-36 object-cover rounded-lg shadow-md transition-transform duration-300"
                style={{
                  transform: `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
                  transformStyle: 'preserve-3d'
                }}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'placeholder-image-url';
                  e.target.className = "w-full h-36 object-cover bg-gray-100 rounded-lg";
                }}
              />
            ) : (
              <div className="w-full h-36 bg-gradient-to-br from-gray-100 to-gray-200 
                flex items-center justify-center rounded-lg">
                <span className="text-gray-400 text-sm font-medium">Pas d'image</span>
              </div>
            )}
          </div>

          {/* Compact Details Grid */}
          <div className="grid grid-cols-2 gap-2 bg-gray-50 p-2 rounded-lg">
            <DetailItem
              label="Marque"
              value={node.Marque}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-green-600" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7 2a1 1 0 00-.707 1.707L7 4.414v3.172a1 1 0 00.293.707l5 5A1 1 0 0013 13h3.172l1.707 1.707A1 1 0 0019 14.414V11a1 1 0 00-.293-.707l-5-5A1 1 0 0013 5H7V2z" clipRule="evenodd" />
                </svg>
              }
            />
            <DetailItem
              label="Modèle"
              value={node.Modele}
              icon={
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                </svg>
              }
            />
            {/* Quantity Section */}
            <div className="flex space-x-20 bg-gray-50 p-2 rounded-lg col-span-2">
              <DetailItem
                label="Quantité"
                value={node.Quantite}
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-purple-600" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
                  </svg>
                }
              />
              <DetailItem
                label="Qté Livrée"
                value={node.totalLivraison}
                icon={
                  <CheckIcon className="h-4 w-4 text-green-600" />
                }
              />
              <DetailItem
                label="Qté Restante"
                value={node.quantiteRestante}
                icon={
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-600" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                  </svg>
                }
              />
            </div>
          </div>


          {/* Compact Date and Budget Section */}
          <div className="flex justify-between items-center bg-gray-100 p-2 rounded-lg">
            <DetailItem
              label="Date"
              value={formatDate(node.DateCommande)}
              className="text-center"
            />
            <DetailItem
              label="Budget"
              value={node.Budget ? `${node.Budget} Ariary` : '-'}
              className="text-center"
            />
          </div>

          {/* Compact Prevision Section */}
          <div className="bg-blue-50 p-2 rounded-lg">
            <p className="text-xs font-medium text-blue-800 mb-0.5">Prévision</p>
            <p className="text-gray-700 text-sm">
              {node.Prevision || 'Aucune prévision disponible'}
            </p>
          </div>
        </CardContent>

        {/* Compact Footer */}
        <CardFooter className="bg-gray-100 p-3 flex justify-between items-center">
          <button
            onClick={() => onDeliver({
              id_com: node.IDCom,
              date_livraison: new Date().toISOString().split('T')[0],
              fournisseur: node.Fournisseur || '',
              garantie: node.Garantie || 0,
              lot_sn: node.LotSN || '',
              quantite_livre: node.Quantite || 0,
              prix_unit: node.PrixUnitaire || 0,
              prix_total: node.PrixTotal || 0,
              reduction: node.Reduction || 0,
              marque: node.Marque || '',
              modele: node.Modele || '',
              destination: node.Prevision || '',
              groupe: node.Groupe?.NomGrp || '',
              id_groupe: node.Groupe?.IDGrp || '',
            })}
            className="flex items-center px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg 
              hover:bg-green-700 transition-colors shadow-md"
          >
            <PaperAirplaneIcon className="h-4 w-4 mr-1.5" />
            Livrer
          </button>
          <div className="flex space-x-1.5">
            <button
              onClick={() => onEdit(commande)}
              className="p-2 rounded-full bg-gray-200 text-gray-700 
                hover:bg-gray-300 transition-colors"
              title="Modifier"
            >
              <PencilIcon className="h-4 w-4" />
            </button>
            <button
              onClick={() => onDelete(node.IDCom)}
              className="p-2 rounded-full bg-red-100 text-red-600 
                hover:bg-red-200 transition-colors"
              title="Supprimer"
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </div>
        </CardFooter>
      </Card>
    </motion.div>
  );
};

const DetailItem = ({ label, value, icon, className = '' }) => (
  <div className={`flex items-center space-x-1.5 ${className}`}>
    {icon && <div className="flex-shrink-0">{icon}</div>}
    <div>
      <p className="text-[10px] font-medium text-gray-500">{label}</p>
      <p className="text-sm text-gray-800 font-semibold truncate">{value || '-'}</p>
    </div>
  </div>
);

export default Carte;
