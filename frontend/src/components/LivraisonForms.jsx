/* eslint-disable react/prop-types */
/* eslint-disable no-unused-vars */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from 'react-toastify';
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, gql } from '@apollo/client';
import apiService from "./apiService";

const GET_UTILISATEURS = gql`
  query {
    utilisateursStockBureau {
      idUser 
      nom
    }
  }
`;

const LivraisonForm = ({ initialData, onSubmit, onClose }) => {
    const [formData, setFormData] = useState({
        id_com: "",
        date_livraison: "",
        fournisseur: "",
        garantie: "",
        lot_sn: "",
        quantite_livre: "",
        prix_unit: "",
        prix_total: "",
        reduction: "",
        marque: "",
        modele: "",
        destination: "",
        groupe: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [serialNumbers, setSerialNumbers] = useState([]);
    const navigate = useNavigate();

    const { data, loading: loadingUtilisateurs } = useQuery(GET_UTILISATEURS);
    const utilisateurs = data?.utilisateursStockBureau || [];

    useEffect(() => {
        if (initialData) {
            setFormData(initialData);
        }
    }, [initialData]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSelectChange = (name, value) => {
        setFormData(prev => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSerialNumberKeyDown = (e) => {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            const trimmedSerial = formData.lot_sn.trim();
            if (trimmedSerial) {
                setSerialNumbers(prev => [...prev, trimmedSerial]);
                setFormData(prev => ({ ...prev, lot_sn: "" }));
            }
        } else if (e.key === 'Backspace' && formData.lot_sn === "") {
            setSerialNumbers(prev => prev.slice(0, -1));
        }
    };

    const removeSerialNumber = (index) => {
        setSerialNumbers(prev => prev.filter((_, i) => i !== index));
    };

    const calculateTotalPrice = () => {
        const quantite = parseInt(formData.quantite_livre) || 0;
        const prixUnitaire = parseFloat(formData.prix_unit) || 0;
        const reduction = parseFloat(formData.reduction) || 0;

        const total = quantite * prixUnitaire;
        const totalAvecReduction = total - (total * (reduction / 100));

        setFormData(prev => ({
            ...prev,
            prix_total: totalAvecReduction >= 0 ? totalAvecReduction.toFixed(2) : "0.00"
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const requiredFields = [
                "date_livraison",
                "quantite_livre",
                "marque",
                "modele",
                "destination",
            ];

            const missingFields = requiredFields.filter(field => !formData[field]);
            if (missingFields.length > 0) {
                throw new Error(`Veuillez remplir les champs suivants : ${missingFields.join(", ")}`);
            }

            const submitData = {
                ...formData,
                lot_sn: serialNumbers.join(";")
            };

            await apiService.creerLivraison(submitData);
            toast.success("Livraison effectuée avec succès !");

            // Refresh the page
            window.location.reload();
            
            onClose();
        } catch (error) {
            setError(error.message);
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="w-full max-w-5xl mx-auto">
            <CardHeader className="bg-[#4B8B32] text-white">
                <h2 className="text-2xl font-bold text-center">Formulaire de Livraison</h2>
            </CardHeader>

            <form onSubmit={handleSubmit}>
                <CardContent className="p-6 space-y-6">
                    {error && (
                        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                            {error}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Date de livraison</label>
                            <Input
                                name="date_livraison"
                                type="date"
                                value={formData.date_livraison}
                                onChange={handleChange}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Groupe</label>
                            <Input
                                name="Groupe"
                                type="text"
                                value={formData.groupe}
                                onChange={handleChange}
                                readOnly
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Marque</label>
                            <Input
                                name="marque"
                                value={formData.marque}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Modèle</label>
                            <Input
                                name="modele"
                                value={formData.modele}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Destination</label>
                            <Select
                                value={formData.destination}
                                onValueChange={(value) => handleSelectChange("destination", value)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Sélectionnez une destination" />
                                </SelectTrigger>
                                <SelectContent>
                                    {utilisateurs.map((user) => (
                                        <SelectItem key={user.idUser} value={user.idUser}>
                                            {user.nom}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Numéros de série</label>
                            <div className="flex flex-wrap gap-2 p-2 border rounded">
                                {serialNumbers.map((sn, index) => (
                                    <Badge
                                        key={index}
                                        variant="secondary"
                                        className="bg-yellow-300 text-[#4B8B32]"
                                        onClick={() => removeSerialNumber(index)}
                                    >
                                        {sn}
                                    </Badge>
                                ))}
                                <Input
                                    className="flex-grow border-none focus:ring-0"
                                    placeholder="Entrez un numéro de série"
                                    name="lot_sn"
                                    value={formData.lot_sn}
                                    onChange={handleChange}
                                    onKeyDown={handleSerialNumberKeyDown}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Quantité livrée</label>
                            <Input
                                name="quantite_livre"
                                type="number"
                                value={formData.quantite_livre}
                                onChange={handleChange}
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Prix unitaire (Ariary)</label>
                            <Input
                                name="prix_unit"
                                type="number"
                                step="0.01"
                                value={formData.prix_unit}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Réduction (%)</label>
                            <Input
                                name="reduction"
                                type="number"
                                step="0.01"
                                min="0" 
                                max="100"
                                value={formData.reduction}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Prix total (Ariary)</label>
                            <Input
                                name="prix_total"
                                type="number"
                                value={formData.prix_total}
                                readOnly
                                className="bg-gray-50"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Fournisseur</label>
                            <Input
                                name="fournisseur"
                                type="text"
                                value={formData.fournisseur}
                                onChange={handleChange}
                                
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="font-bold text-gray-700">Garantie</label>
                            <Input
                                name="garantie"
                                type="text"
                                value={formData.garantie}
                                onChange={handleChange}
                            />
                        </div>
                    </div>
                </CardContent>

                <CardFooter className="flex justify-between gap-4 p-6">
                    <Button
                        type="button"
                        onClick={calculateTotalPrice}
                        className="bg-[#4B8B32] hover:bg-green-600"
                    >
                        Calculer le prix total
                    </Button>

                    <div className="space-x-2">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={onClose}
                        >
                            Annuler
                        </Button>
                        <Button
                            type="submit"
                            disabled={loading}
                            className="bg-[#4B8B32] hover:bg-green-600"
                        >
                            {loading ? "Envoi en cours..." : "Soumettre"}
                        </Button>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
};

export default LivraisonForm;