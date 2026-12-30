@props(['title', 'note' => '', 'fields' => []])
<details class="editor-more" @if($fields && $errors->hasAny($fields)) open @endif>
    <summary><span><strong>{{ $title }}</strong>@if($note)<small>{{ $note }}</small>@endif</span></summary>
    <div class="editor-more-fields">{{ $slot }}</div>
</details>
