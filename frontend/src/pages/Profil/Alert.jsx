// src/components/Alertes.js

import AdminSidebar from "../../components/AdminSidebar";
import Navbar from "../../components/Navbar";
import { useState } from 'react';

const Alertes = () => {
  const alerts = [
    { id: 1, type: 'Critique', message: 'L\'imprimante est en maintenance.', date: '2024-10-20' },
    { id: 2, type: 'Avertissement', message: 'L\'équipement 004 a des problèmes de connexion.', date: '2024-10-21' },
    { id: 3, type: 'Info', message: 'Nouveau matériel ajouté au parc informatique.', date: '2024-10-22' },
    { id: 4, type: 'Critique', message: 'Faible espace disque sur le serveur.', date: '2024-10-22' },
    // Ajoutez plus d'alertes pour tester la pagination
    { id: 5, type: 'Critique', message: 'Une alerte critique.', date: '2024-10-23' },
    { id: 6, type: 'Avertissement', message: 'Une autre alerte.', date: '2024-10-24' },
    { id: 7, type: 'Info', message: 'Information importante.', date: '2024-10-25' },
    { id: 8, type: 'Critique', message: 'Vérifiez le serveur.', date: '2024-10-26' },
    { id: 9, type: 'Avertissement', message: 'Alerte de sécurité.', date: '2024-10-27' },
    { id: 10, type: 'Info', message: 'Mise à jour disponible.', date: '2024-10-28' },
    { id: 11, type: 'Critique', message: 'Erreur fatale détectée.', date: '2024-10-29' },
  ];

  const [currentPage, setCurrentPage] = useState(1);
  const alertsPerPage = 10;

  // Calculer l'index de début et de fin pour les alertes à afficher
  const indexOfLastAlert = currentPage * alertsPerPage;
  const indexOfFirstAlert = indexOfLastAlert - alertsPerPage;
  const currentAlerts = alerts.slice(indexOfFirstAlert, indexOfLastAlert);

  // Changer la page
  const paginate = (pageNumber) => setCurrentPage(pageNumber);

  // Calculer le nombre total de pages
  const totalPages = Math.ceil(alerts.length / alertsPerPage);

  return (
    <div className="flex flex-col h-screen">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <AdminSidebar />
        <main className="flex-grow p-6 overflow-hidden">
          <h1 className="text-2xl font-semibold mb-4">Alertes</h1>
          <table className="min-w-full bg-white border border-gray-200">
            <thead>
              <tr>
                <th className="py-2 px-4 border-b">ID</th>
                <th className="py-2 px-4 border-b">Type</th>
                <th className="py-2 px-4 border-b">Message</th>
                <th className="py-2 px-4 border-b">Date</th>
              </tr>
            </thead>
            <tbody>
              {currentAlerts.map((alert) => (
                <tr key={alert.id}>
                  <td className="py-2 px-4 border-b">{alert.id}</td>
                  <td className={`py-2 px-4 border-b ${alert.type === 'Critique' ? 'text-red-600' : alert.type === 'Avertissement' ? 'text-yellow-600' : 'text-green-600'}`}>
                    {alert.type}
                  </td>
                  <td className="py-2 px-4 border-b">{alert.message}</td>
                  <td className="py-2 px-4 border-b">{alert.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
          
          {/* Pagination */}
          <div className="flex justify-center mt-4">
            {[...Array(totalPages)].map((_, index) => (
              <button
                key={index + 1}
                onClick={() => paginate(index + 1)}
                className={`mx-1 px-3 py-1 border rounded ${currentPage === index + 1 ? 'bg-yellow-600 text-white' : 'bg-red-200'}`}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Alertes;
