import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

const GroupeCarte = ({ group, onClick, materials, colorClass }) => {
    const [stats, setStats] = useState({
        total: 0,
        enStock: 0,
        attribue: 0,
        horsService: 0
    });

    useEffect(() => {
        if (materials) {
            const total = materials.length;
            const enStock = materials.filter(m => m.status === 'EN_STOCK').length;
            const attribue = materials.filter(m => m.status === 'ATTRIBUER').length;
            const horsService = materials.filter(m => m.etat === 'HORS_SERVICE').length;

            setStats({ total, enStock, attribue, horsService });
        } else {
            setStats({ total: 0, enStock: 0, attribue: 0, horsService: 0 });
        }
    }, [materials]);

    if (!group) {
        return (
            <div className="flex justify-center items-center h-32">
                <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
            </div>
        );
    }

    const StatBadge = ({ count, color, label }) => (
        <div className="flex items-center space-x-2">
            <div className={`${color} text-white px-3 py-1 rounded-full text-sm font-medium flex items-center justify-center shadow-sm`}>
                {count}
            </div>
            <span className="text-xs text-gray-600">{label}</span>
        </div>
    );

    return (
        <motion.div
            className={`border-4 border-[#4B8B32] relative p-6 rounded-3xl  shadow-lg hover:shadow-xl transition-shadow ${colorClass || 'bg-white'} w-full max-w-sm`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
        >
            <div className="mb-4">
                <h3 className="text-xl font-semibold text-center text-gray-800 mb-2">{group.NomGrp}</h3>
                <div className="h-px bg-gray-200 w-full" />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <StatBadge
                    count={stats.total}
                    color="bg-gray-500"
                    label="Total"
                />
                <StatBadge
                    count={stats.enStock}
                    color="bg-green-500"
                    label="En stock"
                />
                <StatBadge
                    count={stats.attribue}
                    color="bg-yellow-500"
                    label="Attribués"
                />
                <StatBadge
                    count={stats.horsService}
                    color="bg-red-500"
                    label="Hors service"
                />
            </div>

            <div className="absolute top-2 right-2">
                {stats.horsService > 0 && (
                    <div className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded-full">
                        {stats.horsService} alert{stats.horsService > 1 ? 's' : ''}
                    </div>
                )}
            </div>
        </motion.div>
    );
};

export default GroupeCarte;