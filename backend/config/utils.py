from functools import wraps
from graphql import GraphQLError
from django.contrib.auth import get_user_model



def check_permission(ressource, type_permission):
    from auth_app.models import RolePermission
    def decorator(func):
        @wraps(func)
        def wrapper(self, info, *args, **kwargs):
            user = info.context.user
            
            # Vérification si l'utilisateur est superadmin (accès total)
            if user.role == 'SUPERADMIN':
                return func(self, info, *args, **kwargs)
            
            # Vérifier si l'utilisateur a la permission
            try:
                # Vérifier si le rôle de l'utilisateur a la permission requise
                RolePermission.objects.get(
                    role=user.role,
                    permission__ressource=ressource,
                    permission__type_permission=type_permission
                )
                return func(self, info, *args, **kwargs)
            
            except RolePermission.DoesNotExist:
                raise GraphQLError(f"Vous n'avez pas la permission de {type_permission} {ressource}")
        
        return wrapper
    return decorator


def place_files_in_operations(operations, files_map, files):
    """Process the uploaded files and associate them with the GraphQL operations."""
    for key, file_list in files_map.items():
        for index in file_list:
            operations[key]['variables'][index]['file'] = files[index]
    return operations