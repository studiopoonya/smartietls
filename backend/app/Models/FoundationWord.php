<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class FoundationWord extends Model
{
    protected $fillable = ['user_id', 'word_key', 'box', 'due_at', 'correct', 'wrong'];

    protected function casts(): array
    {
        return ['due_at' => 'datetime'];
    }
}
