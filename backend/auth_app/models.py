from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.core.exceptions import ValidationError

class CustomUserManager(BaseUserManager):
    def create_user(self, identifiant, password=None, **extra_fields):
        if not identifiant:
            raise ValueError('L\'identifiant est obligatoire')
        # Normaliser l'identifiant (bonne pratique)
        user = self.model(
            identifiant=identifiant.lower(),
            **extra_fields
        )
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, identifiant, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'SUPERADMIN')
        
        if extra_fields.get('role') != 'SUPERADMIN':
            raise ValueError('Le superuser doit avoir le rôle SUPERADMIN')
        
        return self.create_user(identifiant, password, **extra_fields)

class CustomUser(AbstractUser):
    ROLE_CHOICES = [
        ('SUPERADMIN', 'Super Admin'),
        ('ADMIN', 'Admin'),
        ('USER', 'Utilisateur'),
    ]
    
    username = None
    identifiant = models.CharField(
        max_length=100, 
        unique=True,
        help_text='Identifiant unique de l\'utilisateur'
    )
    nom = models.CharField(
        max_length=100,
        help_text='Nom complet de l\'utilisateur'
    )
    departement = models.CharField(
        max_length=100,
        help_text='Département de l\'utilisateur'
    )
    role = models.CharField(
        max_length=20, 
        choices=ROLE_CHOICES, 
        default='USER',
        help_text='Rôle de l\'utilisateur dans le système'
    )

    # Ajout des related_name pour résoudre les conflits
    groups = models.ManyToManyField(
        'auth.Group',
        related_name='custom_user_set',
        blank=True,
        verbose_name='groups',
        help_text='The groups this user belongs to.'
    )
    
    user_permissions = models.ManyToManyField(
        'auth.Permission',
        related_name='custom_user_set',
        blank=True,
        verbose_name='user permissions',
        help_text='Specific permissions for this user.'
    )

    USERNAME_FIELD = 'identifiant'
    REQUIRED_FIELDS = ['nom', 'departement']

    objects = CustomUserManager()

    class Meta:
        verbose_name = 'Utilisateur'
        verbose_name_plural = 'Utilisateurs'
        ordering = ['nom']

    def __str__(self):
        return f"{self.nom} ({self.identifiant})"

    def clean(self):
        # Normaliser l'identifiant avant la sauvegarde
        if self.identifiant:
            self.identifiant = self.identifiant.lower()

class Permission(models.Model):
    PERMISSION_TYPES = [
        ('CREATE', 'Créer'),
        ('READ', 'Lire'),
        ('UPDATE', 'Mettre à jour'),
        ('DELETE', 'Supprimer'),
    ]

    RESSOURCES = [
        ('MATERIEL', 'Matériel'),
        ('UTILISATEUR', 'Utilisateur'),
    ]

    nom = models.CharField(
        max_length=100, 
        unique=True,
        help_text='Nom unique de la permission'
    )
    type_permission = models.CharField(
        max_length=10, 
        choices=PERMISSION_TYPES,
        help_text='Type de permission',
        default='READ'
    )
    ressource = models.CharField(
        max_length=20, 
        choices=RESSOURCES,
        help_text='Ressource sur laquelle la permission s\'applique',
        verbose_name='Ressource',
        default='UTILISATEUR'
    )
    description = models.TextField(
        help_text='Description détaillée de la permission'
    )

    def __str__(self):
        return f"{self.get_ressource_display()} - {self.get_type_permission_display()}"

class RolePermission(models.Model):
    role = models.CharField(
        max_length=20, 
        choices=CustomUser.ROLE_CHOICES,
        help_text='Rôle associé à la permission'
    )
    permission = models.ForeignKey(
        Permission, 
        on_delete=models.CASCADE,
        help_text='Permission associée au rôle'
    )

    class Meta:
        verbose_name = 'Permission de rôle'
        verbose_name_plural = 'Permissions des rôles'
        unique_together = ['role', 'permission']
        ordering = ['role', 'permission__nom']

    def __str__(self):
        return f"{self.role} - {self.permission.nom}"

    def clean(self):
        if self.role not in dict(CustomUser.ROLE_CHOICES):
            raise ValidationError({
                'role': f'Le rôle {self.role} n\'est pas valide'
            })