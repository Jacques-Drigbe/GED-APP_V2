<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;
use Spatie\Activitylog\Traits\CausesActivity;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, HasRoles, CausesActivity;

    protected $fillable = [
        'name', 'email', 'password', 'avatar', 'department', 'is_active',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password' => 'hashed',
        'is_active' => 'boolean',
    ];

    public function documents()
    {
        return $this->hasMany(Document::class, 'owner_id');
    }

    public function workflows()
    {
        return $this->hasMany(Workflow::class, 'assigned_to');
    }

    public function sharedDocuments()
    {
        return $this->belongsToMany(Document::class, 'document_shares')
            ->withPivot('permission')
            ->withTimestamps();
    }
}
