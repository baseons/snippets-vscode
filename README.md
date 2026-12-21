# Baseons Snippets

Visual Studio Code extension with language support, snippets, and formatting for Baseons files.

Files can be identified by the `base` filename or the `.base` extension.

## Features

### Snippets

The extension provides shortcuts for creating Baseons blocks and directives:

| Prefix | Result |
| --- | --- |
| `@if` | `@if ... @endif` block |
| `@else` | `@else` directive |
| `@elseif` | `@elseif(...)` directive |
| `@foreach` | `@foreach(...) ... @endforeach` block |
| `@while` | `@while(...) ... @endwhile` block |
| `@for` | `@for(...) ... @endfor` block |
| `@include` | `@include('view')` directive |
| `@section` | `@section('name') ... @endsection` block |
| `@yield` | `@yield('name')` directive |
| `@url` | `@url('path')` directive |
| `@route` | `@route('name')` directive |
| `@server` | `@server('path')` directive |
| `@old` | `@old('name')` directive |
| `@csrf` | `@csrf` directive |
| `@php` | `@php ... @endphp` block |
| `@break` | `@break` directive |
| `@continue` | `@continue` directive |
| `{{` | `{{ expression }}` expression |
| `{{--` | `{{-- comment --}}` comment |

Type the prefix and press `Tab` to expand the snippet.

### Syntax highlighting

The grammar recognizes:

- Baseons comments
- `{{ ... }}` expressions
- `@php ... @endphp` blocks
- Directives with parenthesized parameters
- Directives and expressions inside HTML attributes
- HTML inside tags, including attribute suggestions
- Embedded PHP, CSS, and JavaScript

### Formatting

The extension registers the default formatter for Baseons documents and uses `js-beautify` together with a custom step for organizing language blocks.

The formatter:

- Preserves directives such as `@if`, `@foreach`, `@for`, `@while`, `@section`, and `@php`
- Adjusts indentation for HTML and PHP blocks
- Respects the indentation size and spaces or tabs configured in VS Code
- Keeps a final newline in the file

## Installation

### From a VSIX

1. Generate the package with `npm run package`.
2. In VS Code, open the command palette with `Ctrl+Shift+P`.
3. Run **Extensions: Install from VSIX...**.
4. Select the `.vsix` file generated in the `builds/` folder.

### From source

Requirements:

- Visual Studio Code 1.80 or later
- Node.js and npm

1. Clone the repository.
2. Run `npm install` at the project root.
3. Open the folder in VS Code.
4. Press `F5` to start a development window for the extension.

## Usage

Open a file named `base` or with the `.base` extension. The language will be recognized automatically as **Baseons**.

Block example:

```baseons
@if(condition)
    <p>Active</p>
@elseif(otherCondition)
    <p>Pending</p>
@else
    <p>Inactive</p>
@endif

@foreach($items as $item)
    <p>{{ $item }}</p>
@endforeach
```

To format the document, use:

- `Shift+Alt+F` on Windows/Linux
- `Shift+Option+F` on macOS
- `Ctrl+Shift+P` and run **Format Document**

The formatter is configured as the default for Baseons files.

## Development

Install dependencies and run the tests:

```bash
npm install
npm test
```

To generate the `.vsix` package:

```bash
npm run package
```

## Contributing

Contributions are welcome. To fix an issue or suggest improvements, open an issue or submit a pull request.
