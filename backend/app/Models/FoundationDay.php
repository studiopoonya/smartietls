<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoundationDay extends Model
{
    protected $fillable = ['user_id', 'day', 'steps', 'completed_at'];

    protected function casts(): array
    {
        return ['steps' => 'array', 'completed_at' => 'datetime'];
    }
}
