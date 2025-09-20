import { gql } from '@apollo/client';

// Query to fetch all users
export const GET_USERS = gql`
  query GetUsers {
    users {
      id
      identifiant
      nom
      departement
      role
    }
  }
`;

// Mutation to create a user
export const CREATE_USER = gql`
  mutation CreateUser(
    $identifiant: String!, 
    $password: String!, 
    $nom: String!, 
    $departement: String!, 
    $role: String!
  ) {
    createUser(
      identifiant: $identifiant, 
      password: $password, 
      nom: $nom, 
      departement: $departement, 
      role: $role
    ) {
      user {
        id
        identifiant
        nom
        departement
        role
      }
      success
      message
    }
  }
`;


export const UPDATE_USER = gql`
  mutation UpdateUser(
    $id: ID!, 
    $identifiant: String, 
    $nom: String, 
    $departement: String, 
    $role: String,
    $password: String
  ) {
    updateUser(
      id: $id
      identifiant: $identifiant
      nom: $nom
      departement: $departement
      role: $role
      password: $password
    ) {
      success
      user {
        id
        identifiant
        nom
        departement
        role
      }
      error
    }
  }
`;

export const DELETE_USER = gql`
  mutation DeleteUser($id: ID!) {
    deleteUser(id: $id) {
      success
      error
    }
  }
`;


export const GET_PERMISSIONS = gql`
  query GetAllPermissions {
    permissions { 
      id
      nom
      typePermission
      ressource
      description
    }
  }
`;

export const CREATE_PERMISSION = gql`
  mutation CreatePermission(
    $nom: String!, 
    $typePermission: String!, 
    $ressource: String!, 
    $description: String
  ) {
    createPermission(
      nom: $nom, 
      typePermission: $typePermission, 
      ressource: $ressource, 
      description: $description
    ) {
      permission {
        id
        nom
        typePermission
        ressource
        description
      }
      success
      message
    }
  }
`;

export const UPDATE_PERMISSION = gql`
  mutation UpdatePermission(
    $id: ID!, 
    $nom: String, 
    $typePermission: String, 
    $ressource: String, 
    $description: String
  ) {
    updatePermission(
      id: $id, 
      nom: $nom, 
      typePermission: $typePermission, 
      ressource: $ressource, 
      description: $description
    ) {
      permission {
        id
        nom
        typePermission
        ressource
        description
      }
      success
      message
    }
  }
`;

export const DELETE_PERMISSION = gql`
  mutation DeletePermission($id: ID!) {
    deletePermission(id: $id) {
      success
      message
      id
    }
  }
`;