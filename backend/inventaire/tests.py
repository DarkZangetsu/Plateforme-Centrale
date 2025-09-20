import json
from datetime import date, timedelta
from decimal import Decimal
from django.test import TestCase
from graphene.test import Client
from django.core.files.uploadedfile import SimpleUploadedFile

from .schema.schema import schema  # Votre schéma GraphQL
from .models import Groupe, Materiel, Commande, Livraison, Departement, Utilisateur, Affectation

class GraphQLInventaireTestCase(TestCase):
    def setUp(self):
        # Création des données de test
        self.client = Client(schema)
        
        # Créer un groupe
        self.groupe = Groupe.objects.create(
            Nom_Grp="Service IT",
            Description="Service informatique"
        )
        
        # Créer un département
        self.departement = Departement.objects.create(
            Nom_Dep="Informatique",
            Responsable="John Doe"
        )
        
        # Créer un utilisateur Stock IT
        self.user_stock = Utilisateur.objects.create(
            nom="Agent Stock",
            email="stock@example.com",
            lieu="Siège",
            id_dep=self.departement,
            est_stock_IT=True
        )
        
        # Créer un utilisateur Personnel
        self.user_personnel = Utilisateur.objects.create(
            matricule="EMP001",
            nom="Employee Test",
            email="employee@example.com",
            poste="Développeur",
            lieu="Siège",
            date_embauche=date.today(),
            id_dep=self.departement,
            est_personnel=True
        )

        # Créer un matériel
        self.materiel = Materiel.objects.create(
            numero_serie="SN001",
            id_grp=self.groupe,
            nom_mat="Laptop",
            marque="Dell",
            modele="Latitude",
            prix_achat=Decimal("1000.00"),
            date_achat=date.today(),
            image=SimpleUploadedFile("test.jpg", b"file_content"),
            etat="neuf",
            status="en_stock"
        )

    def test_query_materiels(self):
        query = """
        query {
            materiels {
                NumeroSerie
                nomMat
                marque
                modele
                etat
                status
            }
        }
        """
        
        response = self.client.execute(query)
        self.assertIsNone(response.errors)
        self.assertEqual(len(response.data['materiels']), 1)
        self.assertEqual(response.data['materiels'][0]['NumeroSerie'], "SN001")

    def test_query_materiel_by_numero_serie(self):
        query = """
        query {
            materiel(NumeroSerie: "SN001") {
                NumeroSerie
                nomMat
                etat
                status
            }
        }
        """
        
        response = self.client.execute(query)
        self.assertIsNone(response.errors)
        self.assertEqual(response.data['materiel']['NumeroSerie'], "SN001")

    def test_create_affectation(self):
        mutation = """
        mutation {
            createAffectation(input: {
                NumeroSerie: "SN001",
                IDUser: "%s",
                dateAff: "%s"
            }) {
                affectation {
                    NumeroSerie {
                        status
                    }
                    IDUser {
                        nom
                    }
                    dateAff
                }
            }
        }
        """ % (self.user_personnel.id_user, date.today().isoformat())

        response = self.client.execute(mutation)
        self.assertIsNone(response.errors)
        self.assertEqual(
            response.data['createAffectation']['affectation']['NumeroSerie']['status'],
            'attribue'
        )

    def test_create_livraison(self):
        # Créer d'abord une commande
        commande = Commande.objects.create(
            Groupe=self.groupe,
            Materiel="Laptop",
            Marque="Dell",
            Modele="Latitude",
            Quantite=2,
            Date_Commande=date.today(),
            Priorite="Normale",
            Prevision="Q4 2024",
            Budget=Decimal("2000.00"),
            Image=SimpleUploadedFile("test.jpg", b"file_content")
        )

        mutation = """
        mutation {
            createLivraison(input: {
                idCom: %d,
                dateLivraison: "%s",
                fournisseur: "Dell Inc",
                garantie: "3 ans",
                lotSn: "SN002,SN003",
                quantiteLivre: 2,
                prixUnit: "1000.00",
                prixTotal: "2000.00",
                materiel: "Laptop",
                marque: "Dell",
                modele: "Latitude",
                destination: "stock_IT"
            }) {
                livraison {
                    fournisseur
                    quantiteLivre
                }
            }
        }
        """ % (commande.ID_Com, date.today().isoformat())

        response = self.client.execute(mutation)
        self.assertIsNone(response.errors)
        self.assertEqual(response.data['createLivraison']['livraison']['quantiteLivre'], 2)

    def test_update_materiel_status(self):
        mutation = """
        mutation {
            updateMaterielStatus(input: {
                NumeroSerie: "SN001",
                status: "au_depot"
            }) {
                materiel {
                    status
                    etat
                }
            }
        }
        """

        response = self.client.execute(mutation)
        self.assertIsNone(response.errors)
        self.assertEqual(response.data['updateMaterielStatus']['materiel']['status'], 'au_depot')
        self.assertEqual(response.data['updateMaterielStatus']['materiel']['etat'], 'hors_service')

    def test_query_utilisateurs_by_type(self):
        query = """
        query {
            utilisateurs(estStockIt: true) {
                nom
                email
                estStockIt
            }
        }
        """
        
        response = self.client.execute(query)
        self.assertIsNone(response.errors)
        self.assertEqual(len(response.data['utilisateurs']), 1)
        self.assertEqual(response.data['utilisateurs'][0]['nom'], "Agent Stock")

    def test_materiel_filters(self):
        query = """
        query {
            materiels(etat: "neuf", status: "en_stock") {
                NumeroSerie
                etat
                status
            }
        }
        """
        
        response = self.client.execute(query)
        self.assertIsNone(response.errors)
        self.assertEqual(len(response.data['materiels']), 1)
        self.assertEqual(response.data['materiels'][0]['etat'], "neuf")
