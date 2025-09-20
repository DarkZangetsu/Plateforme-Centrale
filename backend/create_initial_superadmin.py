import os
import django

# Configurez l'environnement Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings') 
django.setup()

from auth_app.models import CustomUser

def create_initial_superadmin():
    try:
        # Vérifiez si un superadmin existe déjà
        if not CustomUser.objects.filter(role='SUPERADMIN').exists():
            superadmin = CustomUser.objects.create_superuser(
                identifiant='admin-it',
                password='@de$!NFRA2025',
                nom='Administrateur',
                departement='IT',
                role='SUPERADMIN'
            )
            print(f"Superadmin créé avec succès !")
            print(f"Identifiant: {superadmin.identifiant}")
            print(f"Rôle: {superadmin.role}")
            print("N'oubliez pas de changer le mot de passe lors de la première connexion !")
        else:
            print("Un superadmin existe déjà dans la base de données.")
            
    except Exception as e:
        print(f"Erreur lors de la création du superadmin: {e}")

if __name__ == '__main__':
    create_initial_superadmin()