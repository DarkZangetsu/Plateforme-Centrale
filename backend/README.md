/Monitoring
├── /backend
│   ├── /backend
│   │   ├── __init__.py
│   │   ├── asgi.py
│   │   ├── settings.py
│   │   ├── urls.py
│   │   └── wsgi.py
│   ├── /users               # Application d'authentification
│   │   ├── admin.py
│   │   ├── apps.py
│   │   ├── models.py
│   │   ├── serializers.py
│   │   ├── views.py
│   │   └── urls.py
│   ├──/inventaire
│   │   ├── __init__.py               # Indique que ce dossier est un module Python
│   │   ├── admin.py                  # Configuration de l'interface d'administration
│   │   ├── apps.py                   # Configuration de l'application
│   │   ├── models.py                 # Définition des modèles Django
│   │   ├── schema.py                 # Définition du schéma GraphQL
│   │   ├── urls.py                   # Configuration des URLs (si vous avez des vues REST ou autre)
│   │   ├── migrations/               # Dossier contenant les fichiers de migration de la base de données
│   │   │   └── __init__.py           # Indique que ce dossier est un module Python
│   │   │
│   ├── manage.py
│   ├── requirements.txt      # Dépendances Python
└── /frontend                 # Frontend du projet (déjà existant)
