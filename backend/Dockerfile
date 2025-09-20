# Utiliser une image Python slim officielle
FROM python:3.11-slim-buster

# Définir le répertoire de travail
WORKDIR /app

# Installer les dépendances système nécessaires, y compris une version récente de SQLite
RUN apt-get update && apt-get install -y \
    gcc \
    wget \
    libsqlite3-dev \
    make \
    && wget https://www.sqlite.org/2023/sqlite-autoconf-3410200.tar.gz \
    && tar -xzf sqlite-autoconf-3410200.tar.gz \
    && cd sqlite-autoconf-3410200 \
    && ./configure --prefix=/usr/local \
    && make && make install \
    && cd .. && rm -rf sqlite-autoconf-3410200* \
    && rm -rf /var/lib/apt/lists/*

# Copier le fichier requirements
COPY requirements.txt .

# Installer les dépendances Python
RUN pip install --no-cache-dir -r requirements.txt

# Copier le reste du code source
COPY . .

# Exposer le port 8000
EXPOSE 8000

# Commande par défaut
CMD ["sh", "-c", "python manage.py makemigrations && \
                  python manage.py migrate && \
                  python create_initial_superadmin.py && \
                  python manage.py runserver 0.0.0.0:8000"]