import React, { useState } from "react";
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';

// Composant boutons d'export
export const ExportButtons = ({ materials, stats, logo }) => {
    const [exportingType, setExportingType] = useState(null);

    // Nouvelle fonction pour calculer les statistiques par groupe
    const calculateGroupStatistics = (materials) => {
        const groupedMaterials = materials.reduce((acc, material) => {
            const groupName = material.idGrp?.NomGrp || 'Sans Groupe';

            if (!acc[groupName]) {
                acc[groupName] = {
                    total: 0,
                    enStock: 0,
                    attribue: 0,
                    horsService: 0,
                    materials: []
                };
            }

            acc[groupName].total++;
            acc[groupName].materials.push(material);

            if (material.status === 'EN_STOCK') acc[groupName].enStock++;
            if (material.status === 'ATTRIBUER') acc[groupName].attribue++;
            if (material.status === 'AU_DEPOT') acc[groupName].horsService++;

            return acc;
        }, {});

        return groupedMaterials;
    };

    // Fonction pour formater les données pour l'export
    const formatStockData = (materials) => {
        const groupedMaterials = calculateGroupStatistics(materials);
        const sortedMaterials = Object.values(groupedMaterials)
            .flatMap(group => group.materials)
            .sort((a, b) => (a.idGrp?.NomGrp || '').localeCompare(b.idGrp?.NomGrp || ''));

        return sortedMaterials.map(material => ({
            'Groupe': material.idGrp?.NomGrp || 'N/A',
            'Marque': material.marque || 'N/A',
            'Modèle': material.modele || 'N/A',
            'Numéro de série': material.numeroSerie || 'N/A',
            'IMEI 1': material.IMEI1 || 'N/A',
            'IMEI 2': material.IMEI2 || 'N/A',
            'Détenteur': material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.nom || 'Non affecté',
            'Departement': material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.idDep?.NomDep || '',
            'Localisation': material.localisation || 'Non renseigné',
            'Date d\'achat': material.dateAchat ? new Date(material.dateAchat).toLocaleDateString() : 'N/A',
            'Date de transmission': material.affectations?.edges.slice(-1)[0]?.node?.DateAff ? new Date(material.affectations?.edges.slice(-1)[0]?.node?.DateAff).toLocaleDateString() : 'N/A',
            'État': material.etat || 'N/A',
            'Statut': material.status || 'N/A',
            'Prix d\'achat (Ariary)': material.prixAchat || 'N/A',
        }));
    };

    // Export PDF
    const exportStockPDF = async (materials, stats, logo) => {
        try {
            setExportingType('pdf');
            const doc = new jsPDF('landscape');
            const currentYear = new Date().getFullYear();

    // Calculate group statistics
    const groupStatistics = calculateGroupStatistics(materials);

    // Configuration des marges et positionnement
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margins = {
        top: 40,
        left: 10,
        right: 10,
        bottom: 20
    };
   
    // En-tête avec logo et informations
    doc.addImage(logo, 'PNG', margins.left, margins.top - 35, 30, 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(75, 139, 50);
    doc.text(`Inventaire Matériels IT - ADES`, pageWidth / 2, margins.top - 10, { align: 'center' });

    // Informations statistiques générales
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(0);
    doc.text(`Année : ${currentYear} | Total : ${stats.total} | En Stock : ${stats.enStock} | Attribué : ${stats.attribue} | Hors service : ${stats.horsService}`,
        pageWidth / 2,
        margins.top + 2,
        { align: 'center' }
    );

    // Trier les matériaux par groupe
    const sortedGroups = Object.keys(groupStatistics).sort((a, b) => a.localeCompare(b));

    // Variables pour la gestion des pages
    let currentY = margins.top + 10;
    let titleRendered = true; // Indique si le titre du groupe a déjà été dessiné

    // Parcourir chaque groupe
    sortedGroups.forEach((groupName) => {
        // Filtrer les matériaux pour ce groupe
        const groupMaterials = materials.filter(
            material => (material.idGrp?.NomGrp || 'Sans Groupe') === groupName
        );

        // Formater les données pour ce groupe
        const formattedGroupData = formatStockData(groupMaterials);

        // Dessiner le titre du groupe avant le tableau si ce n'est pas un saut de page
        if (titleRendered) {
            doc.setFontSize(12);
            doc.setTextColor(75, 139, 50);
            doc.text(groupName, margins.left, currentY);
            currentY += 4; // Espace entre le titre et le tableau
        }

        // Tableau pour ce groupe
        doc.autoTable({
            startY: currentY,
            head: [Object.keys(formattedGroupData[0])],
            body: formattedGroupData.map(item => Object.values(item)),
            theme: 'grid',
            pageBreak: 'avoid',
            tableWidth: 'max',
            margin: { right: margins.right, left: margins.left },

            didDrawPage: (data) => {
                const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
                if (pageNumber > 1 && !titleRendered) { // Redessiner le titre seulement si pas déjà dessiné
                    doc.setFontSize(12);
                    doc.setTextColor(75, 139, 50);
                    doc.text(groupName, margins.left, margins.top + 5);
                    titleRendered = true; // Marquer comme dessiné
                }
                data.settings.margin.top = margins.top + 10; // Ajuster la marge supérieure pour le tableau
            },

            headStyles: {
                fillColor: [75, 139, 50],
                fontSize: 7,
                textColor: [255, 255, 255],
                fontStyle: 'bold',
                cellPadding: 2
            },
            bodyStyles: {
                fontSize: 7,
                cellPadding: 1
            },
            styles: {
                cellHeight: 6,
                overflow: 'linebreak',
                valign: 'middle'
            },
            columnStyles: Object.fromEntries(
                Object.keys(formattedGroupData[0]).map((key, index) => [index, { cellWidth: 'auto' }])
            ),
            willDrawCell: (data) => {
                // Mettre à jour currentY après chaque cellule
                currentY = data.cursor.y;
            },
            didParseCell: (data) => {
                // Ajuster la hauteur de la première ligne si nécessaire
                if (data.row.index === 0 && data.column.index === 0) {
                    data.cell.styles.minCellHeight = 8;
                }
            }
        });

        currentY += 7;

        // Ajouter les statistiques du groupe
        const groupStats = groupStatistics[groupName];
        doc.setFontSize(8);
        doc.setTextColor(0);
        doc.text(
            `Total: ${groupStats.total} | En Stock: ${groupStats.enStock} | Attribué: ${groupStats.attribue} | Hors Service: ${groupStats.horsService}`,
            pageWidth - margins.right,
            currentY + 5,
            { align: 'right' }
        );

        currentY += 10; // Espace pour le prochain groupe

        // Vérifier si on a besoin d'une nouvelle page
        if (currentY >= pageHeight - margins.bottom) {
            doc.addPage();
            currentY = margins.top;
            titleRendered = false; // Indiquer que le titre n'a pas encore été dessiné pour la nouvelle page
        } else {
            titleRendered = true; // Pas besoin de redessiner le titre si pas de saut de page
        }
    });

    // Copyright dynamique à chaque page
    const totalPages = doc.internal.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(100);
        doc.text(`© ADES - Inventaire IT ${currentYear} - Page ${i}/${totalPages}`,
            pageWidth / 2,
            pageHeight - 10,
            { align: 'center' }
        );
    }

            doc.save(`Inventaire_Materiels_IT_ADES_${currentYear}.pdf`);
        } catch (error) {
            console.error('Erreur lors de l\'export PDF:', error);
            alert('Une erreur s\'est produite lors de l\'export PDF');
        } finally {
            setExportingType(null);
        }
    };


    // Export Excel
    const exportStockExcel = async (materials, stats = { total: 0, enStock: 0, attribue: 0, horsService: 0 }) => {
        try {
            setExportingType('excel');
            const currentYear = new Date().getFullYear();

    // Calculate group statistics
    const groupedMaterials = materials.reduce((acc, material) => {
        const groupName = material.idGrp?.NomGrp || 'Sans Groupe';

        if (!acc[groupName]) {
            acc[groupName] = {
                total: 0,
                enStock: 0,
                attribue: 0,
                horsService: 0,
                materials: []
            };
        }

        acc[groupName].total++;
        acc[groupName].materials.push(material);

        if (material.status === 'EN_STOCK') acc[groupName].enStock++;
        if (material.status === 'ATTRIBUER') acc[groupName].attribue++;
        if (material.status === 'AU_DEPOT') acc[groupName].horsService++;

        return acc;
    }, {});

    // If stats not provided, calculate from materials
    if (stats.total === 0) {
        stats = {
            total: materials.length,
            enStock: materials.filter(m => m.status === 'EN_STOCK').length,
            attribue: materials.filter(m => m.status === 'ATTRIBUER').length,
            horsService: materials.filter(m => m.status === 'AU_DEPOT').length
        };
    }

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`Inventaire ${currentYear}`);

    // Define column headers
    const columnHeaders = [
        'Marque', 'Modèle', 'Numéro de série', 'IMEI 1', 'IMEI 2',
        'Détenteur', 'Département', 'Localisation',
        'Date d\'achat', 'Date de transmission',
        'État', 'Statut', 'Prix d\'achat (Ariary)'
    ];

    // Set up column widths
    const columnWidths = [15, 20, 25, 20, 20, 20, 20, 20, 15, 15, 10, 10, 15];
    sheet.columns = columnHeaders.map((header, index) => ({
        header, key: header.toLowerCase().replace(/\s+/g, ''),
        width: columnWidths[index]
    }));

    // Freeze the first two rows
    sheet.views = [{ state: 'frozen', ySplit: 2 }];

    const headerRow = sheet.getRow(1); 

    
     headerRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: '4B8B32' }, 
        };
         cell.font = { bold: true, color: { argb: 'FFFFFF' }}; 
        cell.alignment = { vertical: 'middle', horizontal: 'center' }; 
    });

    // Add general statistics to the first row
    const statsRow = sheet.insertRow(1, [
        `Année : ${currentYear} | Total : ${stats.total} | En Stock : ${stats.enStock} | Attribué : ${stats.attribue} | Hors service : ${stats.horsService}`
    ]);
    sheet.mergeCells(`A${statsRow.number}:M${statsRow.number}`);
    statsRow.font = { bold: true };


    // Sort groups and process each group
    const sortedGroups = Object.keys(groupedMaterials).sort((a, b) => a.localeCompare(b));

    sortedGroups.forEach((groupName) => {
        const group = groupedMaterials[groupName];

        // Add group header row with group statistics
        const groupHeaderRow = sheet.addRow([
            `Groupe: ${groupName} | Total: ${group.total} | En Stock: ${group.enStock} | Attribué: ${group.attribue} | Hors Service: ${group.horsService}`
        ]);
        groupHeaderRow.font = { bold: true, color: { argb: '4B8B32' } };
        sheet.mergeCells(`A${groupHeaderRow.number}:M${groupHeaderRow.number}`);

        // Add materials for this group
        group.materials.forEach(material => {
            sheet.addRow([
                material.marque || 'N/A',
                material.modele || 'N/A',
                material.numeroSerie || 'N/A',
                material.IMEI1 || 'N/A',
                material.IMEI2 || 'N/A',
                material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.nom || 'Non affecté',
                material.affectations?.edges.slice(-1)[0]?.node?.IDUser?.idDep?.NomDep || '',
                material.localisation || 'Non renseigné',
                material.dateAchat ? new Date(material.dateAchat).toLocaleDateString() : 'N/A',
                material.affectations?.edges.slice(-1)[0]?.node?.DateAff ?
                    new Date(material.affectations?.edges.slice(-1)[0]?.node?.DateAff).toLocaleDateString() : 'N/A',
                material.etat || 'N/A',
                material.status || 'N/A',
                material.prixAchat || 'N/A'
            ]);
        });

        // Add empty row for spacing between groups
        sheet.addRow([]);
    });

            const buffer = await workbook.xlsx.writeBuffer();
            const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
            saveAs(blob, `Inventaire_Matériels_IT_ADES_${currentYear}.xlsx`);
        } catch (error) {
            console.error('Erreur lors de l\'export Excel:', error);
            alert('Une erreur s\'est produite lors de l\'export Excel');
        } finally {
            setExportingType(null);
        }
    };

    
    return (
        <div className="flex gap-4 my-4 items-center">
            {/* Bouton Export PDF */}
            <button
                onClick={() => exportStockPDF(materials, stats, logo)}
                disabled={exportingType !== null}
                className={`flex items-center gap-2 px-4 py-2 rounded transition-colors ${exportingType === null
                        ? 'bg-[#4B8B32] text-white hover:bg-[#3a6d27]'
                        : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    }`}
            >
                {exportingType === 'pdf' ? (
                    <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Exportation PDF...
                    </>
                ) : (
                    <>
                        <FileDown className="h-5 w-5" />
                        Exporter en PDF
                    </>
                )}
            </button>

            {/* Bouton Export Excel */}
            <button
                onClick={() => exportStockExcel(materials)}
                disabled={exportingType !== null}
                className={`flex items-center gap-2 px-4 py-2 rounded transition-colors ${exportingType === null
                        ? 'bg-[#4B8B32] text-white hover:bg-[#3a6d27]'
                        : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                    }`}
            >
                {exportingType === 'excel' ? (
                    <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Exportation Excel...
                    </>
                ) : (
                    <>
                        <FileSpreadsheet className="h-5 w-5" />
                        Exporter en Excel
                    </>
                )}
            </button>
        </div>
    );
};