from django.contrib import admin
from .models import Groupe, Materiel, Utilisateur, Departement, Commande, Livraison, Affectation

admin.site.register(Groupe)
admin.site.register(Materiel)
admin.site.register(Utilisateur)
admin.site.register(Departement)
admin.site.register(Commande)
admin.site.register(Livraison)
admin.site.register(Affectation)
