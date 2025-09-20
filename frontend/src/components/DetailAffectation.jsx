import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FileDown, FileText, Monitor, User as UserIcon, Loader2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import logoPath from '../assets/LOGO-ADES_HD.png';

// Composant de chargement avec animation Framer Motion
const LoadingOverlay = () => (
    <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/40 flex items-center justify-center z-50"
    >
        <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
                type: "spring",
                stiffness: 260,
                damping: 20
            }}
            className="bg-white rounded-lg p-6 shadow-xl flex flex-col items-center"
        >
            <Loader2
                className="h-10 w-10 text-[#4B8B32] animate-spin mb-4"
            />
            <p className="text-lg font-semibold text-[#2C5E1A]">
                Exportation en cours...
            </p>
            <p className="text-sm text-gray-500 mt-2">
                Veuillez patienter
            </p>
        </motion.div>
    </motion.div>
);

const Modal = ({ isOpen, onClose, user }) => {
    const modalRef = useRef(null);
    const contentRef = useRef(null);
    const [isExporting, setIsExporting] = useState(false);

    const exportPDF = async () => {
        if (!contentRef.current) return;

        setIsExporting(true);

        try {
            // Options de html2canvas pour une meilleure qualité
            const canvas = await html2canvas(contentRef.current, {
                scale: 2, // Augmente la résolution
                useCORS: true, // Gère les images cross-origin
                logging: false, // Désactive la journalisation
                allowTaint: true, // Permet le rendu de contenu taché
                imageTimeout: 0 // Pas de timeout pour les images
            });

            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'p',
                unit: 'mm',
                format: 'a4',
                compress: true
            });

            const pageWidth = pdf.internal.pageSize.getWidth();
            const pageHeight = pdf.internal.pageSize.getHeight();

            // Ajouter le logo
            const logoWidth = 40;
            const logoHeight = 40;
            pdf.addImage(logoPath, 'PNG', pageWidth - logoWidth - 10, 10, logoWidth, logoHeight);

            // Style pour le titre
            pdf.setTextColor(44, 134, 13); // Vert forêt
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(14);
            pdf.text(`Durablement efficace pour Madagascar`, 10, 30);

            // Sous-titre
            pdf.setTextColor(0, 0, 0);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(12);

            // Calculs pour l'image
            const imgWidth = pageWidth - 20; // Largeur moins marges
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            let position = 50;
            pdf.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);

            // Léger délai pour simuler le traitement
            await new Promise(resolve => setTimeout(resolve, 500));

            pdf.save(`Fiche_détenteur_${user.name}_${user.materials[0].userDepartement}.pdf`);
        } catch (error) {
            console.error('Erreur lors de l\'export PDF :', error);
            alert('Une erreur est survenue lors de l\'export PDF.');
        } finally {
            // Désactiver le chargement après un court délai pour l'expérience utilisateur
            setTimeout(() => {
                setIsExporting(false);
            }, 300);
        }
    };

    if (!isOpen || !user) return null;

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black bg-opacity-40 backdrop-blur-sm p-4"
                >
                    <Card
                        ref={modalRef}
                        className="w-full max-w-4xl mx-auto rounded-xl shadow-2xl border-2 border-[#4B8B32]/20 overflow-hidden relative"
                    >
                        {/* Overlay de chargement */}
                        <AnimatePresence>
                            {isExporting && <LoadingOverlay />}
                        </AnimatePresence>

                        <div ref={contentRef}>
                            <div className="bg-[#4B8B32]/10 p-4 flex items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <UserIcon className="w-8 h-8 text-[#4B8B32]" />
                                    <h2 className="text-2xl font-bold text-[#2C5E1A]">
                                        Fiche détenteur : {user.name}
                                    </h2>
                                </div>
                                <div className="flex items-center space-x-2 text-gray-600">
                                    <FileText className="w-5 h-5" />
                                    <span>Matériels affectés : {user.count}</span>
                                </div>
                            </div>

                            <CardContent className="p-6 space-y-6">
                                {user.materials && user.materials.length > 0 ? (
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {user.materials.map((material) => (
                                            <div
                                                key={material.IDAff}
                                                className="bg-white border border-gray-200 rounded-lg shadow-sm p-4 hover:shadow-md transition-shadow"
                                            >
                                                <div className="flex items-center mb-3 space-x-3">
                                                    <Monitor className="w-6 h-6 text-[#4B8B32]" />
                                                    <h3 className="text-lg font-semibold text-[#2C5E1A]">
                                                        {material.groupe} - {material.marque}
                                                    </h3>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <strong>Modèle :</strong> {material.modele}
                                                        <strong className="block mt-2">Numéro de série :</strong> {material.numeroSerie || 'N/A'}
                                                        <strong className="block mt-2">État :</strong> {material.etatAvantAffectation || 'N/A'}
                                                    </div>
                                                    <div>
                                                        <strong>Description :</strong> {material.description || 'N/A'}
                                                        <strong className="block mt-2">Date d'affectation :</strong> {material.dateAff || 'N/A'}
                                                        <strong className="block mt-2">Date de retour :</strong> {material.dateRetour || 'N/A'}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-center text-gray-500">Aucun matériel affecté</p>
                                )}

                                {user.materials && user.materials.length > 0 && (
                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-6">
                                        <h3 className="text-lg font-semibold text-[#2C5E1A] mb-3">Informations Personnelles</h3>
                                        <div className="grid md:grid-cols-2 gap-2">
                                            <div>
                                                <strong>Nom :</strong> {user.name}
                                                <strong className="block mt-2">Matricule :</strong> {user.materials[0].userMatricule || 'N/A'}
                                            </div>
                                            <div>
                                                <strong>Poste :</strong> {user.materials[0].userPoste || 'N/A'}
                                                <strong className="block mt-2">Département :</strong> {user.materials[0].userDepartement || 'N/A'}
                                            </div>
                                        </div>
                                    </div>
                                )}
                        </CardContent>
                        </div>
                        <CardFooter className="bg-gray-100 p-4 flex justify-end space-x-4">
                            <Button
                                variant="outline"
                                onClick={onClose}
                                disabled={isExporting}
                                className="hover:bg-gray-200 transition-colors"
                            >
                                Fermer
                            </Button>
                            <Button
                                onClick={exportPDF}
                                disabled={isExporting}
                                className="flex items-center gap-2 bg-[#4B8B32] text-white hover:bg-[#3a6d27] transition-colors"
                            >
                                <FileDown className="h-5 w-5" />
                                Exporter en PDF
                            </Button>
                        </CardFooter>
                    </Card>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default Modal;