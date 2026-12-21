const assert = require('node:assert/strict');
const { formatBaseons } = require('../formatter');

const options = {
    indent_size: 4,
    indent_char: ' ',
    preserve_newlines: true,
    max_preserve_newlines: 2,
    end_with_newline: true,
    indent_scripts: 'normal',
    indent_inner_html: true
};

const formattedLoop = formatBaseons(
    '<div>\n    @for($index = 0; $index < 3; $index++) <p>Item {{ $index + 1 }}</p>\n        @endfor\n</div>',
    options
);
assert.match(formattedLoop, /\n    @for\(/);
assert.match(formattedLoop, /\n    @endfor\n/);

const formattedNestedBlocks = formatBaseons(
    '<div>\n    @if($show)\n        @foreach($items as $item)\n        <p>{{ $item }}</p>\n            @endforeach\n        @else\n            <p>Empty</p>\n    @endif\n</div>',
    options
);
assert.match(formattedNestedBlocks, /\n    @if\(\$show\)/);
assert.match(formattedNestedBlocks, /\n    @foreach\(/);
assert.match(formattedNestedBlocks, /\n    @endforeach\n/);
assert.match(formattedNestedBlocks, /\n    @else\n/);
assert.match(formattedNestedBlocks, /\n    @endif\n/);

const formattedPhpBlock = formatBaseons(
    '<div>\n@php\n$test = \'test\';\nif ($test) {\n$test .= \'ok\';\n}\n@endphp\n</div>',
    options
);
assert.match(formattedPhpBlock, /\n    @php\n/);
assert.match(formattedPhpBlock, /\n        \$test = 'test';\n/);
assert.match(formattedPhpBlock, /\n        if \(\$test\) \{\n/);
assert.match(formattedPhpBlock, /\n            \$test .= 'ok';\n/);
assert.match(formattedPhpBlock, /\n        \}\n/);
assert.match(formattedPhpBlock, /\n    @endphp\n/);
