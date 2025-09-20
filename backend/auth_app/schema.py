import graphene
from graphene_django import DjangoObjectType
from django.contrib.auth import get_user_model
from graphql_jwt.decorators import login_required, superuser_required
import graphql_jwt
from django.contrib.auth import authenticate
from graphql_jwt.shortcuts import get_token
from .models import Permission, RolePermission  

class UserType(DjangoObjectType):
    class Meta:
        model = get_user_model()
        fields = ('id', 'identifiant', 'nom', 'departement', 'role')

class PermissionType(DjangoObjectType):
    class Meta:
        model = Permission

class RolePermissionType(DjangoObjectType):
    class Meta:
        model = RolePermission

class Login(graphene.Mutation):
    class Arguments:
        identifiant = graphene.String(required=True)
        password = graphene.String(required=True)

    success = graphene.Boolean()
    token = graphene.String()
    user = graphene.Field(UserType)
    message = graphene.String()

    def mutate(self, info, identifiant, password):
        user = authenticate(username=identifiant, password=password)
        
        if user is not None:
            token = get_token(user)
            return Login(
                success=True,
                token=token,
                user=user,
                message="Connexion réussie"
            )
        return Login(
            success=False,
            token=None,
            user=None,
            message="Identifiant ou mot de passe incorrect"
        )

class CreateUser(graphene.Mutation):
    user = graphene.Field(UserType)
    success = graphene.Boolean()
    message = graphene.String()

    class Arguments:
        identifiant = graphene.String(required=True)
        password = graphene.String(required=True)
        nom = graphene.String(required=True)
        departement = graphene.String(required=True)
        role = graphene.String(required=True)

    @superuser_required
    def mutate(self, info, identifiant, password, nom, departement, role):
        try:
            user = get_user_model()(
                identifiant=identifiant,
                nom=nom,
                departement=departement,
                role=role
            )
            user.set_password(password)
            user.save()
            return CreateUser(
                user=user,
                success=True,
                message="Utilisateur créé avec succès"
            )
        except Exception as e:
            return CreateUser(
                user=None,
                success=False,
                message=str(e)
            )
            
class UpdateUser(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        identifiant = graphene.String()
        nom = graphene.String()
        departement = graphene.String()
        role = graphene.String()
        password = graphene.String()

    success = graphene.Boolean()
    user = graphene.Field(UserType)
    error = graphene.String()

    @superuser_required
    def mutate(self, info, id, identifiant=None, nom=None, 
               departement=None, role=None, password=None):
        try:
            user = get_user_model().objects.get(id=id)
            
            # Update fields that are provided
            if identifiant is not None:
                user.identifiant = identifiant
            if nom is not None:
                user.nom = nom
            if departement is not None:
                user.departement = departement
            if role is not None:
                user.role = role
            
            # Update password if provided
            if password is not None:
                user.set_password(password)
            
            user.save()
            
            return UpdateUser(
                success=True,
                user=user,
                error=None
            )
        
        except get_user_model().DoesNotExist:
            return UpdateUser(
                success=False,
                user=None,
                error="Utilisateur non trouvé"
            )
        except Exception as e:
            return UpdateUser(
                success=False,
                user=None,
                error=str(e)
            )

class DeleteUser(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()
    error = graphene.String()

    @superuser_required
    def mutate(self, info, id):
        try:
            user = get_user_model().objects.get(id=id)
            user.delete()
            
            return DeleteUser(
                success=True,
                error=None
            )
        
        except get_user_model().DoesNotExist:
            return DeleteUser(
                success=False,
                error="Utilisateur non trouvé"
            )
        except Exception as e:
            return DeleteUser(
                success=False,
                error=str(e)
            )
            

# Operation CRUD de permission : 

class CreatePermission(graphene.Mutation):
    class Arguments:
        nom = graphene.String(required=True)
        type_permission = graphene.String(required=True)
        ressource = graphene.String(required=True)
        description = graphene.String(required=False)

    permission = graphene.Field(PermissionType)
    success = graphene.Boolean()
    message = graphene.String()

    @superuser_required
    def mutate(self, info, nom, type_permission, ressource, description=None):
        try:
            # Valider les choix
            if type_permission not in dict(Permission.PERMISSION_TYPES):
                return CreatePermission(
                    permission=None,
                    success=False,
                    message=f"Type de permission invalide. Choix possibles : {[t[0] for t in Permission.PERMISSION_TYPES]}"
                )
            
            if ressource not in dict(Permission.RESSOURCES):
                return CreatePermission(
                    permission=None,
                    success=False,
                    message=f"Ressource invalide. Choix possibles : {[r[0] for r in Permission.RESSOURCES]}"
                )
            
            # Vérifier l'unicité de la permission
            existing_permission = Permission.objects.filter(
                type_permission=type_permission,
                ressource=ressource
            ).exists()
            
            if existing_permission:
                return CreatePermission(
                    permission=None,
                    success=False,
                    message="Une permission similaire existe déjà"
                )
            
            # Créer la nouvelle permission
            permission = Permission.objects.create(
                nom=nom,
                type_permission=type_permission,
                ressource=ressource,
                description=description or f"Permission de {type_permission} pour {ressource}"
            )
            
            return CreatePermission(
                permission=permission,
                success=True,
                message="Permission créée avec succès"
            )
        
        except Exception as e:
            return CreatePermission(
                permission=None,
                success=False,
                message=str(e)
            )

class UpdatePermission(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)
        nom = graphene.String()
        type_permission = graphene.String()
        ressource = graphene.String()
        description = graphene.String()

    permission = graphene.Field(PermissionType)
    success = graphene.Boolean()
    message = graphene.String()

    @superuser_required
    def mutate(self, info, id, nom=None, type_permission=None, ressource=None, description=None):
        try:
            # Récupérer la permission existante
            permission = Permission.objects.get(id=id)
            
            # Valider les choix si fournis
            if type_permission and type_permission not in dict(Permission.PERMISSION_TYPES):
                return UpdatePermission(
                    permission=None,
                    success=False,
                    message=f"Type de permission invalide. Choix possibles : {[t[0] for t in Permission.PERMISSION_TYPES]}"
                )
            
            if ressource and ressource not in dict(Permission.RESSOURCES):
                return UpdatePermission(
                    permission=None,
                    success=False,
                    message=f"Ressource invalide. Choix possibles : {[r[0] for r in Permission.RESSOURCES]}"
                )
            
            # Mettre à jour les champs
            if nom is not None:
                permission.nom = nom
            if type_permission is not None:
                permission.type_permission = type_permission
            if ressource is not None:
                permission.ressource = ressource
            if description is not None:
                permission.description = description
            
            permission.save()
            
            return UpdatePermission(
                permission=permission,
                success=True,
                message="Permission mise à jour avec succès"
            )
        
        except Permission.DoesNotExist:
            return UpdatePermission(
                permission=None,
                success=False,
                message="Permission non trouvée"
            )
        except Exception as e:
            return UpdatePermission(
                permission=None,
                success=False,
                message=str(e)
            )

class DeletePermission(graphene.Mutation):
    class Arguments:
        id = graphene.ID(required=True)

    success = graphene.Boolean()
    message = graphene.String()

    @superuser_required
    def mutate(self, info, id):
        try:
            # Récupérer la permission
            permission = Permission.objects.get(id=id)
            
            # Vérifier s'il existe des rôles associés à cette permission
            role_permissions = RolePermission.objects.filter(permission=permission)
            
            # Supprimer d'abord les associations de rôle
            role_permissions.delete()
            
            # Supprimer la permission
            permission.delete()
            
            return DeletePermission(
                success=True,
                message="Permission supprimée avec succès"
            )
        
        except Permission.DoesNotExist:
            return DeletePermission(
                success=False,
                message="Permission non trouvée"
            )
        except Exception as e:
            return DeletePermission(
                success=False,
                message=str(e)
            )

class AssignPermission(graphene.Mutation):
    role_permission = graphene.Field(RolePermissionType)
    success = graphene.Boolean()
    message = graphene.String()

    class Arguments:
        role = graphene.String(required=True)
        permission_id = graphene.ID(required=True)

    @superuser_required
    def mutate(self, info, role, permission_id):
        try:
            permission = Permission.objects.get(id=permission_id)
            role_permission = RolePermission.objects.create(
                role=role,
                permission=permission
            )
            return AssignPermission(
                role_permission=role_permission,
                success=True,
                message="Permission assignée avec succès"
            )
        except Permission.DoesNotExist:
            return AssignPermission(
                role_permission=None,
                success=False,
                message="Permission non trouvée"
            )

class Mutation(graphene.ObjectType):
    token_auth = graphql_jwt.ObtainJSONWebToken.Field()
    verify_token = graphql_jwt.Verify.Field()
    refresh_token = graphql_jwt.Refresh.Field()
    login = Login.Field()
    create_user = CreateUser.Field()
    assign_permission = AssignPermission.Field()
    update_user = UpdateUser.Field()
    delete_user = DeleteUser.Field() 
    create_permission = CreatePermission.Field()
    update_permission = UpdatePermission.Field()
    delete_permission = DeletePermission.Field()

class Query(graphene.ObjectType):
    me = graphene.Field(UserType)
    users = graphene.List(UserType)
    user = graphene.Field(UserType, id=graphene.ID())
    permissions = graphene.List(PermissionType)
    role_permissions = graphene.List(RolePermissionType, role=graphene.String())
    all_permissions = graphene.List(PermissionType)
    
    
    @login_required
    def resolve_me(self, info):
        return info.context.user

    @login_required
    def resolve_users(self, info):
        return get_user_model().objects.all()

    @login_required
    def resolve_user(self, info, id):
        return get_user_model().objects.get(id=id)

    @login_required
    def resolve_permissions(self, info):
        return Permission.objects.all()
    
    @login_required
    def resolve_all_permissions(self, info):
        return Permission.objects.all()

    @login_required
    def resolve_role_permissions(self, info, role=None):
        if role:
            return RolePermission.objects.filter(role=role)
        return RolePermission.objects.all()
    
    #Permission  
    permission_by_id = graphene.Field(
        PermissionType, 
        id=graphene.ID(required=True)
    )
    
    # Filtrer les permissions par ressource ou type de permission
    filtered_permissions = graphene.List(
        PermissionType, 
        ressource=graphene.String(), 
        type_permission=graphene.String()
    )

    @login_required
    def resolve_all_permissions(self, info):
        return Permission.objects.all()

    @login_required
    def resolve_permission_by_id(self, info, id):
        try:
            return Permission.objects.get(id=id)
        except Permission.DoesNotExist:
            return None

    @login_required
    def resolve_filtered_permissions(self, info, ressource=None, type_permission=None):
        queryset = Permission.objects.all()
        
        if ressource:
            queryset = queryset.filter(ressource=ressource)
        
        if type_permission:
            queryset = queryset.filter(type_permission=type_permission)
        
        return queryset


schema = graphene.Schema(query=Query, mutation=Mutation)