const assert = require('node:assert/strict');
const { formatBaseons } = require('../formatter');
const packageJson = require('../package.json');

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
    '<div>\n    @for($index = 0; $index < 3; $index++)\n    <p>Item {{ $index + 1 }}</p>\n    @endfor\n</div>',
    options
);
assert.match(formattedLoop, /\n    @for\(/);
assert.match(formattedLoop, /\n        <p>Item \{\{ \$index \+ 1 \}\}<\/p>\n/);
assert.match(formattedLoop, /\n    @endfor\n/);
assert.equal(
    packageJson.contributes.configurationDefaults['[baseons]']['editor.defaultFormatter'],
    `${packageJson.publisher}.${packageJson.name}`
);

const formattedSectionElements = formatBaseons(
    '@section(\'test\')\n'
    + '<div>\n'
    + '<label>Estado</label>\n'
    + '<select>\n'
    + '<option>Selecione</option>\n'
    + '@foreach(estados() as $estado)\n'
    + '<option>{{ $estado }}</option>\n'
    + '@endforeach\n'
    + '</select>\n'
    + '</div>\n'
    + '@endsection',
    options
);
const sectionElementLines = formattedSectionElements.split('\n')
    .filter(line => /<\/?(div|label|select|option)\b|@foreach|@endforeach/.test(line));
assert.deepEqual(
    sectionElementLines.map(line => line.match(/^ */)[0].length),
    [4, 8, 8, 12, 12, 16, 12, 8, 4]
);

const formattedSiblingLoop = formatBaseons(
    '<div>\n'
    + '    @for($index = 0; $index < 3; $index++)\n'
    + '        <p>First</p>\n'
    + '            <p>Second</p>\n'
    + '                <p>Third</p>\n'
    + '    @endfor\n'
    + '</div>',
    options
);
const siblingParagraphs = formattedSiblingLoop.split('\n')
    .filter(line => line.includes('<p>'));
assert.deepEqual(
    siblingParagraphs.map(line => line.match(/^ */)[0].length),
    [8, 8, 8]
);

const formattedMisindentedLoop = formatBaseons(
    '                @for($index = 0; $index < 3; $index++)\n'
    + '                        {{}} <p>Item {{ $index + 1 }}</p>\n'
    + '                            {{}}\n'
    + '                            <p>Item {{ $index + 1 }}</p>\n\n'
    + '                @endfor',
    options
);
assert.match(formattedMisindentedLoop, /\n {20}\{\{\}\}\n/);
assert.match(formattedMisindentedLoop, /\n {20}<p>Item \{\{ \$index \+ 1 \}\}<\/p>\n/);
assert.match(formattedMisindentedLoop, /\n {16}@endfor\n/);

const formattedNestedBlocks = formatBaseons(
    '<div>\n    @if($show)\n        @foreach($items as $item)\n        <p>{{ $item }}</p>\n            @endforeach\n        @else\n            <p>Empty</p>\n    @endif\n</div>',
    options
);
assert.match(formattedNestedBlocks, /\n    @if\(\$show\)/);
assert.match(formattedNestedBlocks, /\n        @foreach\(/);
assert.match(formattedNestedBlocks, /\n            <p>\{\{ \$item \}\}<\/p>\n/);
assert.match(formattedNestedBlocks, /\n        @endforeach\n/);
assert.match(formattedNestedBlocks, /\n    @else\n/);
assert.match(formattedNestedBlocks, /\n    @endif\n/);
assert.match(formattedNestedBlocks, /\n        <p>Empty<\/p>\n/);

const formattedAllBlocks = formatBaseons(
    '<div>\n@if($show)\n<p>Shown</p>\n@elseif($other)\n<p>Other</p>\n@else\n<p>Hidden</p>\n@endif\n@foreach($items as $item)\n<p>{{ $item }}</p>\n@endforeach\n@while($running)\n<p>Running</p>\n@endwhile\n@for($i = 0; $i < 2; $i++)\n<p>{{ $i }}</p>\n@endfor\n@section(\'content\')\n<p>Section</p>\n@endsection\n</div>',
    options
);
assert.match(formattedAllBlocks, /\n    @if\(\$show\)\n/);
assert.match(formattedAllBlocks, /\n        <p>Shown<\/p>\n/);
assert.match(formattedAllBlocks, /\n    @elseif\(\$other\)\n/);
assert.match(formattedAllBlocks, /\n    @foreach\(/);
assert.match(formattedAllBlocks, /\n        <p>\{\{ \$item \}\}<\/p>\n/);
assert.match(formattedAllBlocks, /\n    @endforeach\n/);
assert.match(formattedAllBlocks, /\n    @while\(/);
assert.match(formattedAllBlocks, /\n    @endwhile\n/);
assert.match(formattedAllBlocks, /\n    @for\(/);
assert.match(formattedAllBlocks, /\n    @endfor\n/);
assert.match(formattedAllBlocks, /\n    @section\(/);
assert.match(formattedAllBlocks, /\n    @endsection\n/);

const formattedSectionDirectives = formatBaseons(
    '@section(\'content\')\n@url\n@php\n$test = \'test\';\n@endphp\n@endsection',
    options
);
assert.match(formattedSectionDirectives, /\n    @url\n/);
assert.match(formattedSectionDirectives, /\n    @php\n/);
assert.match(formattedSectionDirectives, /\n        \$test = 'test';\n/);
assert.match(formattedSectionDirectives, /\n    @endphp\n/);
assert.match(formattedSectionDirectives, /\n@endsection\n/);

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

const formattedInlineIf = formatBaseons(
    '@if(condition)<p>ola</p>@endif\n'
    + '    <p>ops</p>',
    options
);
assert.equal(
    formattedInlineIf,
    '@if(condition)<p>ola</p>@endif\n<p>ops</p>\n'
);

const formattedInlineIfInDiv = formatBaseons(
    '<div>\n'
    + '    @if(condition)<p>ola</p>@endif\n'
    + '        <p>ops</p>\n'
    + '</div>',
    options
);
assert.match(formattedInlineIfInDiv, /\n    @if\(condition\)<p>ola<\/p>@endif\n/);
assert.match(formattedInlineIfInDiv, /\n    <p>ops<\/p>\n/);
