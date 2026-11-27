<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JournalRead extends Model
{
    protected $fillable = ['user_id', 'pmcid', 'title', 'journal', 'year', 'authors', 'starred', 'starred_at', 'last_read_at'];

    protected function casts(): array
    {
        return [
            'starred'      => 'boolean',
            'starred_at'   => 'datetime',
            'last_read_at' => 'datetime',
        ];
    }

    public function toCard(): array
    {
        return [
            'id'         => $this->pmcid,
            'title'      => $this->title,
            'journal'    => $this->journal,
            'year'       => $this->year,
            'authors'    => $this->authors,
            'starred'    => $this->starred,
            'lastReadAt' => $this->last_read_at?->toIso8601String(),
        ];
    }
}
