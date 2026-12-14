<!DOCTYPE html>
<html>
<body>
    <ul class="<?= $cls ?>">
        <?php foreach ($items as $item): ?>
            <li>
                <a href="<?= $item['url'] ?>">
                    <?= $item['label'] ?>
                </a>
                <br>
            </li>
        <?php endforeach; ?>
    </ul>
    <p>
        Hello
        world
    </p>
    <script>
        if (a < b) { x = [1,
            2]; }
    </script>
    <div>
        <?php if ($x) { ?>
            <span>yes</span>
        <?php } ?>
    </div>
</body>
</html>
