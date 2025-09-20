# Étape de construction
FROM node:20.16.0-alpine as build
WORKDIR /app

# Installation des dépendances nécessaires pour la compilation
RUN apk add --no-cache python3 make g++

# Copie des fichiers de configuration
COPY package.json package-lock.json ./

# Installation des dépendances avec npm ci pour un build reproductible
RUN npm ci --platform=linux --arch=x64

# Installation spécifique des dépendances supplémentaires
RUN npm install axios vite --save

# Copie du reste des fichiers du projet
COPY . .

# Construction de l'application
RUN npm run build

# Étape de production avec Nginx
FROM nginx:alpine as production
WORKDIR /app

# Copier la configuration Nginx
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copier les fichiers buildés de l'étape précédente
COPY --from=build /app/dist /usr/share/nginx/html

# Copier le fichier .env dans l'image Docker
COPY .env /app/.env

# Exposer le port 80
EXPOSE 80

# Démarrer Nginx
CMD ["nginx", "-g", "daemon off;"]

# Étape de développement
FROM node:20.16.0-alpine as development
WORKDIR /app

# Installation des dépendances nécessaires pour la compilation
RUN apk add --no-cache python3 make g++

# Copier les fichiers et dépendances de l'étape de construction
COPY --from=build /app ./

# S'assurer que les binaires npm sont dans le PATH
ENV PATH /app/node_modules/.bin:$PATH

# Installation des dépendances de développement
RUN npm install

# Exposition du port de développement Vite
EXPOSE 5173

# Commande pour démarrer le serveur de développement
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]