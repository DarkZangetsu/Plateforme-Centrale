#!/bin/bash

# Exécuter les migrations de la base de données
python manage.py migrate

# Exécuter le script de création du superadmin
python create_initial_superadmin.py

# Démarrer le serveur Django
python manage.py runserver 0.0.0.0:8000