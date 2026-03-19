<?php

namespace Database\Seeders;

use App\Models\Document;
use App\Models\Folder;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Create roles
        $adminRole  = Role::firstOrCreate(['name' => 'admin']);
        $editorRole = Role::firstOrCreate(['name' => 'editor']);
        $viewerRole = Role::firstOrCreate(['name' => 'viewer']);

        // Create admin user
        $admin = User::firstOrCreate(
            ['email' => 'admin@ged-ivoprest.ci'],
            [
                'name'       => 'Administrateur GED',
                'password'   => Hash::make('password'),
                'department' => 'Informatique',
                'is_active'  => true,
            ]
        );
        $admin->assignRole('admin');

        // Create editor
        $editor = User::firstOrCreate(
            ['email' => 'editeur@ged-ivoprest.ci'],
            [
                'name'       => 'Jean-Marc Éditeur',
                'password'   => Hash::make('password'),
                'department' => 'Documentation',
                'is_active'  => true,
            ]
        );
        $editor->assignRole('editor');

        // Create viewer
        $viewer = User::firstOrCreate(
            ['email' => 'lecteur@ged-ivoprest.ci'],
            [
                'name'       => 'Marie Lectrice',
                'password'   => Hash::make('password'),
                'department' => 'Comptabilité',
                'is_active'  => true,
            ]
        );
        $viewer->assignRole('viewer');

        // Create default tags
        $tags = [
            ['name' => 'Contrat',    'color' => '#E53935'],
            ['name' => 'Facture',    'color' => '#FB8C00'],
            ['name' => 'Rapport',    'color' => '#1E88E5'],
            ['name' => 'Procédure',  'color' => '#43A047'],
            ['name' => 'RH',         'color' => '#8E24AA'],
            ['name' => 'Finance',    'color' => '#00897B'],
            ['name' => 'Juridique',  'color' => '#D81B60'],
            ['name' => 'Technique',  'color' => '#546E7A'],
        ];

        foreach ($tags as $tagData) {
            Tag::firstOrCreate(['name' => $tagData['name']], $tagData);
        }

        // Create folders
        $rootFolder = Folder::firstOrCreate(
            ['name' => 'Documents Généraux', 'owner_id' => $admin->id, 'parent_id' => null],
            ['color' => '#2E7D32', 'icon' => 'folder']
        );

        $subfolders = [
            ['name' => 'Contrats & Juridique', 'color' => '#C62828', 'icon' => 'gavel'],
            ['name' => 'Ressources Humaines',  'color' => '#6A1B9A', 'icon' => 'people'],
            ['name' => 'Finance & Comptabilité','color' => '#1565C0', 'icon' => 'account_balance'],
            ['name' => 'Procédures Internes',  'color' => '#2E7D32', 'icon' => 'assignment'],
        ];

        foreach ($subfolders as $sub) {
            Folder::firstOrCreate(
                ['name' => $sub['name'], 'owner_id' => $admin->id, 'parent_id' => $rootFolder->id],
                array_merge($sub, ['owner_id' => $admin->id, 'parent_id' => $rootFolder->id])
            );
        }

        // Sample documents
        $sampleDocs = [
            ['title' => 'Règlement Intérieur 2024', 'status' => 'published', 'extension' => 'pdf'],
            ['title' => 'Contrat Type Prestataire', 'status' => 'published', 'extension' => 'docx'],
            ['title' => 'Rapport Annuel Q4 2023',   'status' => 'published', 'extension' => 'pdf'],
            ['title' => 'Procédure Archivage v2',   'status' => 'draft',     'extension' => 'docx'],
            ['title' => 'Politique Sécurité SI',    'status' => 'under_review','extension' => 'pdf'],
        ];

        foreach ($sampleDocs as $doc) {
            Document::firstOrCreate(
                ['title' => $doc['title'], 'owner_id' => $admin->id],
                array_merge($doc, [
                    'owner_id'    => $admin->id,
                    'folder_id'   => $rootFolder->id,
                    'description' => 'Document de démonstration généré automatiquement.',
                    'version'     => '1.0',
                    'file_size'   => rand(50000, 5000000),
                ])
            );
        }

        $this->command->info('✅ Base de données initialisée avec succès !');
        $this->command->info('👤 Admin: admin@ged-ivoprest.ci / password');
        $this->command->info('✏️  Éditeur: editeur@ged-ivoprest.ci / password');
        $this->command->info('👁️  Lecteur: lecteur@ged-ivoprest.ci / password');
    }
}
