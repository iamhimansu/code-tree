<?php
#[Route('/x', methods: [
    'GET',
])]
$result = match ($status) {
    'a' => foo(
        1,
        2,
    ),
    default => null,
};
$q = DB::table('users')
    ->where('active', 1)
    ->get([
        'id',
        'name',
    ]);
