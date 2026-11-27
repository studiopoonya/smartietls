<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per learner and article: whether they starred it and when they last opened it.
        Schema::create('journal_reads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('pmcid', 20);
            $table->string('title', 500);
            $table->string('journal', 255)->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('authors', 255)->nullable();
            $table->boolean('starred')->default(false);
            $table->timestamp('starred_at')->nullable();
            $table->timestamp('last_read_at')->nullable();
            $table->timestamps();
            $table->unique(['user_id', 'pmcid']);
            $table->index(['user_id', 'last_read_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('journal_reads');
    }
};
