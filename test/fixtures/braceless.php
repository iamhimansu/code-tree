<?php
function check($x, $items) {
    if ($x > 1)
        return 'big';
    elseif ($x === 1)
        return 'one';
    else
        return 'small';

    foreach ($items as $item)
        if ($item)
            echo $item;

    for ($i = 0; $i < 3; $i++)
        foo($i, [
            'a' => 1,
        ]);

    while ($x--)
        foreach ($items as $y) {
            bar($y);
        }

    if ($x) foo();
    if ($x): ?>
        <p>alt syntax</p>
    <?php endif;

    do {
        $x++;
    } while ($x < 5);

    $obj->if = 1;
    return $x;
}
