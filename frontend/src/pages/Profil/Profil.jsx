/* eslint-disable react/prop-types */
import { gql, useQuery } from '@apollo/client';
import {
    Briefcase,
    Settings,
    Computer,
    User,
    Network,
} from "lucide-react";
import { ExclamationCircleIcon } from "@heroicons/react/24/outline";
import Navbar from "../../components/Navbar";
import AdminSidebar from "../../components/AdminSidebar";

// GraphQL query to fetch current user's information
const GET_CURRENT_USER = gql`
    query GetCurrentUser {
        me {
            id
            identifiant
            nom
            departement
            role
        }
    }
`;

const ProfileInfo = ({ icon, label, value }) => (
    <div className="flex items-center space-x-3 text-gray-600 mb-2">
        {icon}
        <span className="font-medium">{label}:</span>
        <span>{value}</span>
    </div>
);

const StatCard = ({ icon, label, value }) => (
    <div className="bg-white rounded-lg shadow p-4 flex items-center space-x-4">
        {icon}
        <div>
            <p className="text-gray-500 text-sm">{label}</p>
            <p className="text-xl font-bold text-[#4B8B32]">{value}</p>
        </div>
    </div>
);

export default function Profils() {
    const { loading, error, data } = useQuery(GET_CURRENT_USER);

    if (loading) return <div>Chargement...</div>;
    if (error) return <div>Erreur de chargement : {error.message}</div>;

    const user = data.me;

    return (
        <div className="flex flex-col h-screen">
            <Navbar />
            <div className="flex flex-1 overflow-hidden">
                <AdminSidebar />
                <main className="mt-20 flex-grow p-6 overflow-hidden">
                    <div className="bg-white rounded-lg shadow p-6 mb-6">
                        <div className="flex justify-between items-center mb-6">
                            <h1 className="text-2xl font-semibold text-gray-800">
                                Profil Administrateur
                            </h1>
                            {/* <button className="bg-[#4B8B32] text-white px-4 py-2 rounded-lg hover:bg-[#3a6d27] transition duration-300">
                                Modifier le profil
                            </button> */}
                        </div>
                        <div className="flex items-center space-x-4 mb-6">
                            <div className="w-20 h-20 bg-[#4B8B32] rounded-full flex items-center justify-center">
                                <User className="w-10 h-10 text-white" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">{user.nom}</h2>
                                <p className="text-gray-600">{user.role}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <ProfileInfo
                                icon={<Briefcase className="w-5 h-5 text-[#4B8B32]" />}
                                label="Identifiant"
                                value={user.identifiant}
                            />
                            <ProfileInfo
                                icon={<Briefcase className="w-5 h-5 text-[#4B8B32]" />}
                                label="Département"
                                value={user.departement}
                            />
                            <ProfileInfo
                                icon={<Settings className="w-5 h-5 text-[#4B8B32]" />}
                                label="Rôle"
                                value={user.role}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                        <StatCard
                            icon={<Computer className="w-8 h-8 text-[#4B8B32]" />}
                            label="Équipements en ligne"
                            value="0" // À remplacer par des données réelles si disponibles
                        />
                        <StatCard
                            icon={<User className="w-8 h-8 text-[#4B8B32]" />}
                            label="Utilisateurs actifs"
                            value="0" // À remplacer par des données réelles si disponibles
                        />
                        <StatCard
                            icon={<Network className="w-8 h-8 text-[#4B8B32]" />}
                            label="Appareils non conformes"
                            value="0" // À remplacer par des données réelles si disponibles
                        />
                        <StatCard
                            icon={<ExclamationCircleIcon className="w-8 h-8 text-[#4B8B32]" />}
                            label="Alertes critiques"
                            value="0" // À remplacer par des données réelles si disponibles
                        />
                    </div>

                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold text-gray-800 mb-4">
                            Activités récentes
                        </h2>
                        <p className="text-gray-500">Aucune activité récente disponible.</p>
                    </div>
                </main>
            </div>
        </div>
    );
}