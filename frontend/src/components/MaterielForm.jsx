import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";

const MaterielForm = ({
  onSubmit,
  initialData,
  groups,
  onCancel
}) => {
  const [formData, setFormData] = useState(initialData || {
    numeroSerie: '',
    marque: '',
    modele: '',
    idGrp: '',
    etat: 'NEUF',
    status: 'EN_STOCK',
    dateAchat: '',
    prixAchat: '',
    localisation: '',
    // image: null
  });

  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await onSubmit(formData);
      if (onCancel) onCancel();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bg-white rounded-lg w-full p-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <form onSubmit={handleSubmit} className="space-y-4 w-full">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col items-center">
            <label htmlFor="numeroSerie" className="text-center font-bold text-gray-700">Numéro de série</label>
            <Input
              id="numeroSerie"
              name="numeroSerie"
              value={formData.numeroSerie}
              onChange={handleChange}
              placeholder="Numéro de série"
              
            />
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="marque" className="text-center font-bold text-gray-700">Marque</label>
            <Input
              id="marque"
              name="marque"
              value={formData.marque}
              onChange={handleChange}
              placeholder="Marque"
              required
            />
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="modele" className="text-center font-bold text-gray-700">Modèle</label>
            <Input
              id="modele"
              name="modele"
              value={formData.modele}
              onChange={handleChange}
              placeholder="Modèle"
              required
            />
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="idGrp" className="text-center font-bold text-gray-700">Groupe</label>
            <Select
              name="idGrp"
              value={formData.idGrp}
              onValueChange={(value) => handleChange({ target: { name: 'idGrp', value } })}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Groupe" />
              </SelectTrigger>
              <SelectContent>
                {groups.map(group => (
                  <SelectItem key={group.IDGrp} value={group.IDGrp}>
                    {group.NomGrp}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="etat" className="text-center font-bold text-gray-700">État</label>
            <Select
              name="etat"
              value={formData.etat}
              onValueChange={(value) => handleChange({ target: { name: 'etat', value } })}
            >
              <SelectTrigger>
                <SelectValue placeholder="État" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NEUF">NEUF</SelectItem>
                <SelectItem value="OPERATIONNEL">OPÉRATIONNEL</SelectItem>
                <SelectItem value="HORS_SERVICE">HORS_SERVICE</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="status" className="text-center font-bold text-gray-700">Status</label>
            <Select
              name="status"
              value={formData.status}
              onValueChange={(value) => handleChange({ target: { name: 'status', value } })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="EN_STOCK">EN_STOCK</SelectItem>
                <SelectItem value="ATTRIBUER">ATTRIBUÉ</SelectItem>
                <SelectItem value="AU_DEPOT">AU_DÉPÔT</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="dateAchat" className="text-center font-bold text-gray-700">Date d'achat</label>
            <Input
              type="date"
              id="dateAchat"
              name="dateAchat"
              value={formData.dateAchat}
              onChange={handleChange}
              required
            />
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="prixAchat" className="text-center font-bold text-gray-700">Prix d'achat</label>
            <Input
              type="number"
              id="prixAchat"
              name="prixAchat"
              value={formData.prixAchat}
              onChange={handleChange}
              placeholder="Prix d'achat"
            />
          </div>
          <div className="flex flex-col items-center">
            <label htmlFor="localisation" className="text-center font-bold text-gray-700">Localisation</label>
            <Select
              name="localisation"
              value={formData.localisation}
              onValueChange={(value) => handleChange({ target: { name: 'localisation', value } })}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Localisation" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Centre de production ANTANANARIVO">Centre de production ANTANANARIVO</SelectItem>
                <SelectItem value="Centre de production FIANARANTSOA">Centre de production FIANARANTSOA</SelectItem>
                <SelectItem value="Centre de vente ANTALAHA">Centre de vente ANTALAHA</SelectItem>
                <SelectItem value="Centre de vente ANTANANARIVO">Centre de vente ANTANANARIVO</SelectItem>
                <SelectItem value="Centre de vente ANTSIRABE">Centre de vente ANTSIRABE</SelectItem>
                <SelectItem value="Centre de vente ANTSOHIHY">Centre de vente ANTSOHIHY</SelectItem>
                <SelectItem value="Centre de vente DIEGO">Centre de vente DIEGO</SelectItem>
                <SelectItem value="Centre de vente FIANARANTSOA">Centre de vente FIANARANTSOA</SelectItem>
                <SelectItem value="Centre de vente FORT DAUPHIN">Centre de vente FORT DAUPHIN</SelectItem>
                <SelectItem value="Centre de vente MAJUNGA">Centre de vente MAJUNGA</SelectItem>
                <SelectItem value="Centre de vente MANAKARA">Centre de vente MANAKARA</SelectItem>
                <SelectItem value="OCentre de vente MORONDAVA">Centre de vente MORONDAVA</SelectItem>
                <SelectItem value="Centre de vente TAMATAVE">Centre de vente TAMATAVE</SelectItem>
                <SelectItem value="Centre de vente TULEAR">Centre de vente TULEAR</SelectItem>
                <SelectItem value="Centre VERT EJEDA">Centre VERT EJEDA</SelectItem>
                <SelectItem value="Direction Nationale & Centre de Production TULEAR">Direction Nationale & Centre de Production TULEAR</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
        </div>

        <div className="flex flex-col items-center">
            <label htmlFor="image" className="text-center font-bold text-gray-700">Image</label>
            <Input
              type="file"
              id="image"
              name="image"
              onChange={(e) => handleChange({
                target: {
                  name: 'image',
                  value: e.target.files[0]
                }
              })}
              accept="image/*"
            />
          </div>

        <div className="flex justify-end space-x-4 mt-4">
          <Button
            type="button"
            onClick={onCancel}
            className="mr-2 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg shadow hover:bg-gray-400 transition-colors duration-200"
          >
            Annuler
          </Button>
          <Button type="submit" className="bg-[#4B8B32] hover:bg-[#3d7029]">
            {initialData ? 'Mettre à jour' : 'Ajouter'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default MaterielForm;

