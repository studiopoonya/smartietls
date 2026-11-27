<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per learner and English Foundations word: its Leitner box and when it is due again.
        Schema::create('foundation_words', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('word_key', 60);
            $table->unsignedTinyInteger('box')->default(0);
            $table->timestamp('due_at')->nullable();
            $table->unsignedInteger('correct')->default(0);
            $table->unsignedInteger('wrong')->default(0);
            $table->timestamps();
            $table->unique(['user_id', 'word_key']);
            $table->index(['user_id', 'due_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('foundation_words');
    }
};
