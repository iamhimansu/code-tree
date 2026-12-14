<?php
// comment with ] and ( and #[ ok
$config = [
    'name' => 'app',
    'db' => [
        'host' => "local[host]",
        'opts' => array(
            'timeout' => 5,
            'retry' => 3,
        ),
    ],

    'routes' => array_map(fn($r) => [
        'path' => $r,
    ], $list),
    'sql' => <<<SQL
        SELECT * FROM t WHERE (a = '[')
        SQL,
];

return view('home', [
    'user' => $user,
    'items' => $items,
]);
