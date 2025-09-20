import graphene
from auth_app.schema import Query as UserQuery, Mutation as UserMutation
from inventaire.schema.schema import Query as InventaireQuery, Mutation as InventaireMutation

class Query(UserQuery, InventaireQuery, graphene.ObjectType):
    pass

class Mutation(UserMutation, InventaireMutation, graphene.ObjectType):
    pass

schema = graphene.Schema(query=Query, mutation=Mutation)
