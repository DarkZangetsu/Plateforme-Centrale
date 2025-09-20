import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Card, CardHeader, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

const ReturnStockModal = ({ isOpen, onClose, onReturn, stockList, newEntry, setNewEntry }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 overflow-y-auto bg-black bg-opacity-40 backdrop-blur-sm"
                >
                    <Card className="mt-12 w-full max-w-3xl mx-auto rounded-lg shadow-lg">
                        <CardHeader className="bg-[#4B8B32] text-white rounded-t-lg">
                            <h3 className="text-2xl font-bold text-center">Retour en Stock</h3>
                        </CardHeader>
                        <CardContent className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex flex-col items-center">
                                    <label className="text-center font-bold text-gray-700">Date de retour</label>
                                    <Input
                                        type="date"
                                        value={newEntry.dateRetour || ''}
                                        onChange={(e) => setNewEntry({ ...newEntry, dateRetour: e.target.value })}
                                    />
                                </div>

                                <div className="flex flex-col items-center">
                                    <label className="text-center font-bold text-gray-700">Stock retour</label>
                                    <Select
                                        value={newEntry.stockRetour}
                                        onValueChange={(value) => setNewEntry({ ...newEntry, stockRetour: value })}
                                        placeholder="Sélectionner le stock"
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Sélectionner le stock" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {stockList.map((stock) => (
                                                <SelectItem key={stock.id} value={stock.id}>
                                                    {stock.nom}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                        <CardFooter className="flex justify-end space-x-4 mt-4">
                            <Button variant="outline" onClick={onClose}>Annuler</Button>
                            <Button onClick={() => onReturn(newEntry)}>Retourner</Button>
                        </CardFooter>
                    </Card>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default ReturnStockModal;