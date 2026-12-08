/**
 * Encodes a caller-supplied identifier so it is sent as a single URL path
 * segment. Without this, identifiers containing `/`, `?` or `#` can escape
 * the path segment they were intended for (including `..` traversal resolved
 * by the URL parser) or inject query parameters/fragments.
 */
function urlEncodePathSegment(pathSegment: string): string {
    const encoded = encodeURIComponent(pathSegment);

    // URL parsers resolve exact dot segments even when they are percent-encoded
    // (`%2E` and `%2E%2E` are treated as `.` and `..`), so encode the dots a
    // second time to keep those rare identifiers inside their path segment.
    if (encoded === '.') {
        return '%252E';
    }
    if (encoded === '..') {
        return '%252E%252E';
    }

    return encoded;
}

export = urlEncodePathSegment;
