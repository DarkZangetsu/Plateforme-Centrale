import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql, useMutation, ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';

// Configuration du client Apollo avec gestion du JWT
const httpLink = createHttpLink({
  uri: 'http://localhost:8000/graphql/'
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : "",
    }
  };
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache()
});

// Définition de la mutation LOGIN
const LOGIN_MUTATION = gql`
  mutation Login($identifiant: String!, $password: String!) {
    login(identifiant: $identifiant, password: $password) {
      success
      token
      user {
        id
        identifiant
        nom
        departement
        role
      }
      message
    }
  }
`;

const WelcomeScreen = () => {
  const navigate = useNavigate();
  const [identifiant, setIdentifiant] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Initialisation de la mutation avec gestion des erreurs JWT
  const [login, { loading }] = useMutation(LOGIN_MUTATION, {
    client,
    onCompleted: async (data) => {
      if (data.login.success) {
        try {
          // Vérification et stockage du token
          const token = data.login.token;
          if (!token) throw new Error('Token invalide');
          
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(data.login.user));
          
          // Configuration du header d'autorisation
          await client.resetStore();
          
          setTimeout(() => {
            navigate('/dashboard');
          },100);
          
        } catch (error) {
          setErrorMessage('Erreur d\'authentification');
          console.error('Erreur JWT:', error);
        }
      } else {
        setErrorMessage(data.login.message);
      }
    },
    onError: (error) => {
      setErrorMessage(error.message);
      console.error('Erreur GraphQL:', error);
    }
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    
    try {
      await login({
        variables: {
          identifiant,
          password
        }
      });
    } catch (error) {
      console.error('Erreur lors de la connexion:', error);
      setErrorMessage('Erreur de connexion au serveur');
    }
  };

  return (
    <div className="w-full p-8 flex items-center justify-center">
      <form className="space-y-4 w-full max-w-md" onSubmit={handleSubmit}>
        {errorMessage && (
          <div className="p-3 text-sm text-red-600 bg-red-100 rounded-md">
            {errorMessage}
          </div>
        )}
        
        <div>
          <label
            htmlFor="identifiant"
            className="block text-sm font-medium text-[#4B8B32]"
          >
            Identifiant
          </label>
          <input
            type="text"
            id="identifiant"
            value={identifiant}
            onChange={(e) => setIdentifiant(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#4B8B32] focus:border-[#4B8B32]"
          />
        </div>
        
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-[#4B8B32]"
          >
            Mot de passe
          </label>
          <input
            type="password"
            id="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 block w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-[#4B8B32] focus:border-[#4B8B32]"
          />
        </div>
        
        <div className="flex justify-center">
          <button
            type="submit"
            disabled={loading}
            className={`py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-[#4B8B32] hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#4B8B32] ${
              loading ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default WelcomeScreen;
