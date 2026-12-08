'use strict';

var Airtable = require('../lib/airtable');
var testHelpers = require('./test_helpers');

describe('Table', function() {
    var airtable;
    var testExpressApp;
    var teardownAsync;

    beforeAll(function() {
        return testHelpers.getMockEnvironmentAsync().then(function(env) {
            airtable = env.airtable;
            testExpressApp = env.testExpressApp;
            teardownAsync = env.teardownAsync;
        });
    });

    afterAll(function() {
        return teardownAsync();
    });

    it('throws an error without a table reference', function() {
        return expect(() => {
            airtable.base('app123').table();
        }).toThrow();
    });

    describe('URL path encoding', function() {
        it('leaves a normal table ID unchanged', function() {
            var base = airtable.base('app123');
            var table = new Airtable.Table(base._base, 'tbl123', null);
            expect(table._urlEncodedNameOrId()).toBe('tbl123');
        });

        it('sends a table ID containing path traversal sequences as one encoded path segment', function() {
            var base = airtable.base('app123');
            var table = new Airtable.Table(base._base, 'tbl1/../../../appOther/Table', null);
            expect(table._urlEncodedNameOrId()).toBe('tbl1%2F..%2F..%2F..%2FappOther%2FTable');
        });

        it('encodes a table name', function() {
            var table = airtable.base('app123').table('Table/Name');
            expect(table._urlEncodedNameOrId()).toBe('Table%2FName');
        });

        it('uses the encoded table ID in request paths', function() {
            var base = airtable.base('app123');
            var table = new Airtable.Table(base._base, 'tbl1?filterByFormula=x', null);
            testExpressApp.set('handler override', function(req, res) {
                expect(req.path).toBe('/v0/app123/tbl1%3FfilterByFormula%3Dx');
                expect(req.query.get('filterByFormula')).toBeNull();
                res.json({records: []});
            });

            return table.select().firstPage();
        });
    });
});
