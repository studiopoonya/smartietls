<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StoryRead extends Model
{
    protected $fillable = ['user_id', 'slug', 'finished_at'];

    protected function casts(): array
    {
        return ['finished_at' => 'datetime'];
    }
}
