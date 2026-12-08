'use strict';

var testHelpers = require('./test_helpers');

describe('record deletion', function() {
    var airtable;
    var testExpressApp;
    var teardownAsync;

    beforeEach(function() {
        return testHelpers.getMockEnvironmentAsync().then(function(env) {
            airtable = env.airtable;
            testExpressApp = env.testExpressApp;
            teardownAsync = env.teardownAsync;
        });
    });

    afterEach(function() {
        return teardownAsync();
    });

    describe('URL path encoding', function() {
        function expectDeleteRequest(recordId, expectedPath) {
            testExpressApp.set('handler override', function(req, res) {
                expect(req.method).toBe('DELETE');
                expect(req.url).toBe(expectedPath + '?');
                expect(req.query.get('filterByFormula')).toBeNull();
                res.json({id: recordId, deleted: true});
            });

            return airtable
                .base('app123')
                .table('Table')
                .destroy(recordId)
                .then(function(deletedRecord) {
                    expect(deletedRecord.id).toBe(recordId);
                });
        }

        it('leaves a normal record ID unchanged', function() {
            return expectDeleteRequest('rec123', '/v0/app123/Table/rec123');
        });

        it('sends path traversal sequences as one encoded path segment', function() {
            return expectDeleteRequest(
                'rec1/../../../appOther/Table/recTarget',
                '/v0/app123/Table/rec1%2F..%2F..%2F..%2FappOther%2FTable%2FrecTarget'
            );
        });

        it('does not let a record ID inject query parameters', function() {
            return expectDeleteRequest(
                'recX?filterByFormula=RECORD_ID()',
                '/v0/app123/Table/recX%3FfilterByFormula%3DRECORD_ID()'
            );
        });
    });

    it('can delete one record', function() {
        return airtable
            .base('app123')
            .table('Table')
            .destroy('rec123')
            .then(function(deletedRecord) {
                expect(deletedRecord.id).toBe('rec123');
            });
    });

    it('can delete one record and call a callback', function(done) {
        airtable
            .base('app123')
            .table('Table')
            .destroy('rec123', function(err, deletedRecord) {
                expect(err).toBeNull();
                expect(deletedRecord.id).toBe('rec123');
                done();
            });
    });

    it('can throw an error if a single record delete fails', function() {
        testExpressApp.set('handler override', function(req, res) {
            res.status(402).json({
                error: {message: 'foo bar'},
            });
        });

        return airtable
            .base('app123')
            .table('Table')
            .destroy('rec123')
            .then(
                function() {
                    throw new Error('Promise unexpectedly fufilled.');
                },
                function(err) {
                    expect(err.statusCode).toBe(402);
                    expect(err.message).toBe('foo bar');
                }
            );
    });

    it('can delete multiple records', function() {
        return airtable
            .base('app123')
            .table('Table')
            .destroy(['rec123', 'rec456'])
            .then(function(deletedRecords) {
                expect(deletedRecords).toHaveLength(2);
                expect(deletedRecords[0].id).toBe('rec123');
                expect(deletedRecords[1].id).toBe('rec456');
            });
    });

    it('can throw an error if a multi-record delete fails', function() {
        testExpressApp.set('handler override', function(req, res) {
            res.status(402).json({
                error: {message: 'foo bar'},
            });
        });

        return airtable
            .base('app123')
            .table('Table')
            .destroy(['rec123', 'rec456'])
            .then(
                function() {
                    throw new Error('Promise unexpectedly fufilled.');
                },
                function(err) {
                    expect(err.statusCode).toBe(402);
                    expect(err.message).toBe('foo bar');
                }
            );
    });

    it('can delete multiple records and call a callback', function(done) {
        airtable
            .base('app123')
            .table('Table')
            .destroy(['rec123', 'rec456'], function(err, deletedRecords) {
                expect(err).toBeNull();
                expect(deletedRecords).toHaveLength(2);
                expect(deletedRecords).toHaveLength(2);
                expect(deletedRecords[0].id).toBe('rec123');
                expect(deletedRecords[1].id).toBe('rec456');
                done();
            });
    });
});
