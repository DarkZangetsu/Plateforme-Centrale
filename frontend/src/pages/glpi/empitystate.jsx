/* eslint-disable react/no-unescaped-entities */
import { ShieldCheck } from "lucide-react"

const EmptySTate = () => {
    <div className="flex felx-col items-center justify-center py-12">
      <ShieldCheck className="w-16 h-16 text-[#4B8B32] mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">
        Aucun Ordinateur trouvé
      </h3>
      <p className="text-sm text-gray-500 text-center max-w-sm">
          Il n'y a actuellement aucun Ordinateur dans la base de donnée de GLPI
      </p>
    </div>
  }


  export default EmptySTate;