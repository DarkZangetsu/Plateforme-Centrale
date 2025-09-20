import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import WelcomeScreen from './pages/login/WelcomeScreen';
import Inventaire from './pages/Inventaire/Inventaire';
import Commande from './pages/Inventaire/Commande/Commande';
import CommandeHistorique from './pages/Inventaire/Commande/Historique';
import Stock from './pages/Inventaire/Stock';
import Utilisateur from './pages/Inventaire/Utilisateur';
import Attribution from './pages/Inventaire/Attribution';
import Administration from './pages/Administration/Administration';
import Groupe from './pages/Administration/Groupes';
import Departement from './pages/Administration/Departement';
import Materiel from './pages/Administration/Materiels';
import Personnel from './pages/Administration/Personnel';
import AdminCommande from './pages/Administration/Historique';
import AdminHistoriqueLivraison from './pages/Administration/HistoriqueLivraison';
import AdminAttribution from './pages/Administration/Attribution';
import AdminStock from './pages/Administration/Stock';
import AdminBureau from './pages/Administration/Bureau';
import Profils from './pages/Profil/Profil';
import Alertes from './pages/Profil/Alert';
import Utilisateurs from './pages/Profil/Utilisateur';
import FileUpload from './components/FileUpload';
import ProtectedLayout from './ProtectedLayout';
import Permissions from './pages/Profil/Permissions';
import RoleBasedRoute from './RoleBasedRoute';
import Imprimante from './pages/Administration/Imprimante'; 
import ZabbixMapDashboard from './pages/zabbix/zabbixDashboard';
import PersistentDashboard from './pages/zabbix/PersistentDashboard';
import Ordinateurs from './pages/glpi/ordinateurs';
import Moniteurs from './pages/glpi/moniteurs';
import EquipementsReseau from './pages/glpi/equipementsReseau.jsx';
import Peripheriques from './pages/glpi/peripheriques.jsx';
import Imprimantes from './pages/glpi/imprimantes.jsx';


function App() {
  return (
    <Router>
      <PersistentDashboard>
        <ZabbixMapDashboard />
      </PersistentDashboard>
      
      <Routes>
        {/* Route publique - page de connexion */}
        <Route path="/" element={<WelcomeScreen />} />

        {/* Routes protégées */}
        <Route element={<ProtectedLayout />}>
      
          {/* Routes Inventaire - accessibles à USER et au-delà */}
          <Route element={<RoleBasedRoute allowedRoles={['USER', 'ADMIN', 'SUPERADMIN']} />}>
            <Route path="/Inventaire" element={<Inventaire />} />
            <Route path="/Inventaire/Commande" element={<Commande />} />
            <Route path="/Inventaire/Commande/Historique" element={<CommandeHistorique />} />
            <Route path="/Inventaire/Stock" element={<Stock />} />
            <Route path="/Inventaire/Utilisateur" element={<Utilisateur />} />
            <Route path="/Inventaire/Attribution" element={<Attribution />} />
          </Route>

          {/* Routes Admin - accessibles uniquement à ADMIN et SUPERADMIN (Equipes IT) */}
          <Route element={<RoleBasedRoute allowedRoles={['ADMIN', 'SUPERADMIN']} />}>
            <Route path="/Administration" element={<Administration />} />
            <Route path="/administration/profil" element={<Profils />} />
            <Route path="/administration/materiels" element={<Materiel />} />
            <Route path="/administration/Personnel" element={<Personnel />} />
            <Route path="/administration/stock" element={<AdminStock />} />
            <Route path="/administration/bureau" element={<AdminBureau />} />
            <Route path="/administration/departement" element={<Departement />} />
            <Route path="/administration/commande/historique" element={<AdminCommande />} />
            <Route path="/administration/commande/historiqueLivraison" element={<AdminHistoriqueLivraison />} />
            <Route path="/administration/attribution" element={<AdminAttribution />} />
            <Route path="/administration/imprimante" element={<Imprimante />} /> 

            {/* Dashboards Infrastructure */}
            <Route path="/dashboard" element={<></>} />
          </Route>

          {/* Routes Superadmin - accessibles uniquement à SUPERADMIN */}
          <Route element={<RoleBasedRoute allowedRoles={['SUPERADMIN']} />}>
            <Route path="/administration/utilisateurs" element={<Utilisateurs />} />
            <Route path="/administration/permissions" element={<Permissions />} />
            <Route path="/administration/alertes" element={<Alertes />} />
            <Route path="/administration/stock" element={<AdminStock />} />
            <Route path="/administration/bureau" element={<AdminBureau />} />
            <Route path="/administration/departement" element={<Departement />} />
            <Route path="/administration/groupes" element={<Groupe />} />
            <Route path="/Administration/glpi/ordinateurs" element={<Ordinateurs />} />
            <Route path="/Administration/glpi/moniteurs"  element={<Moniteurs />} />
            <Route path="/Administration/glpi/serveurs"  element={<EquipementsReseau />} />
            <Route path="/Administration/glpi/peripheriques"  element={<Peripheriques />} />
            <Route path="/Administration/glpi/imprimantes"  element={<Imprimantes />} />

          </Route>

          {/* Autres */}
          <Route path="/upload" element={<FileUpload />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;