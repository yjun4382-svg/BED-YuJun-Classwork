require('dotenv').config();

const express = require('express');
const sql = require('mssql');

const app = express();
app.use(express.json());

const dbConfig = {
    server: process.env.DB_SERVER || 'localhost',
    port: Number(process.env.DB_PORT) || 1433,
    database: process.env.DB_NAME || 'NPBookstore',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    options: {
        trustServerCertificate: true
    }
};

function parseSmallInt(value) {
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    if (!/^\d+$/.test(String(value))) return null;

    const number = Number(value);
    return Number.isInteger(number) && number > 0 && number <= 32767
        ? number
        : null;
}

function validName(name) {
    return typeof name === 'string' && name.trim().length > 0 && name.trim().length <= 50;
}

function isConflict(err) {
    return err.number === 2627 || err.number === 2601 || err.number === 547;
}

function sendDatabaseError(res, err) {
    console.error(err);

    if (isConflict(err)) {
        return res.status(409).json({ error: 'The change conflicts with existing data' });
    }

    return res.status(500).json({ error: 'Database error' });
}

async function closeConnection(connection) {
    if (!connection) return;

    try {
        await connection.close();
    } catch (err) {
        console.error('Error closing database connection:', err);
    }
}

// SESSION 1: simple Express routes
app.get('/', (req, res) => {
    res.send('Welcome to the Book Category API');
});

app.get('/categories', (req, res) => {
    res.status(200).json([
        { id: 1, name: 'Fiction' },
        { id: 2, name: 'Non-Fiction' },
        { id: 3, name: 'Biography' }
    ]);
});

app.get('/about', (req, res) => {
    res.send('This is the Book Category API for NPBookstore.');
});

// SESSION 1: check that the app can read from the database
app.get('/db-test', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .query('SELECT COUNT(*) AS Total FROM Author');

        res.status(200).json({
            connected: true,
            authors: result.recordset[0].Total
        });
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2: GET all authors
app.get('/authors', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .query('SELECT AuthorID, Name FROM Author');

        res.status(200).json(result.recordset);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2: GET one author by ID
app.get('/authors/:id', async (req, res) => {
    const authorId = parseSmallInt(req.params.id);
    if (authorId === null) {
        return res.status(400).json({ error: 'Invalid author ID' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.SmallInt, authorId);

        const result = await request.query(
            'SELECT AuthorID, Name FROM Author WHERE AuthorID = @id'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2: POST a new author
app.post('/authors', async (req, res) => {
    const authorId = parseSmallInt(req.body?.authorId);
    const name = req.body?.name;

    if (authorId === null || !validName(name)) {
        return res.status(400).json({
            error: 'authorId and a name of 1 to 50 characters are required'
        });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.SmallInt, authorId);
        request.input('name', sql.VarChar(50), name.trim());

        const result = await request.query(`
            INSERT INTO Author (AuthorID, Name)
            OUTPUT INSERTED.AuthorID, INSERTED.Name
            VALUES (@id, @name)
        `);

        res.status(201).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2: PUT replaces an author's name
app.put('/authors/:id', async (req, res) => {
    const authorId = parseSmallInt(req.params.id);
    const name = req.body?.name;

    if (authorId === null) {
        return res.status(400).json({ error: 'Invalid author ID' });
    }
    if (!validName(name)) {
        return res.status(400).json({ error: 'A name of 1 to 50 characters is required' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.SmallInt, authorId);
        request.input('name', sql.VarChar(50), name.trim());

        const result = await request.query(`
            UPDATE Author
            SET Name = @name
            OUTPUT INSERTED.AuthorID, INSERTED.Name
            WHERE AuthorID = @id
        `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2: DELETE an author
app.delete('/authors/:id', async (req, res) => {
    const authorId = parseSmallInt(req.params.id);
    if (authorId === null) {
        return res.status(400).json({ error: 'Invalid author ID' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('id', sql.SmallInt, authorId);

        const result = await request.query(
            'DELETE FROM Author WHERE AuthorID = @id'
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Author not found' });
        }

        res.status(204).send();
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2 PRACTICE: GET all publishers
app.get('/publishers', async (req, res) => {
    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const result = await connection.request()
            .query('SELECT PublisherID, Name FROM Publisher');

        res.status(200).json(result.recordset);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2 PRACTICE: GET one publisher by ID
app.get('/publishers/:publisherId', async (req, res) => {
    const publisherId = parseSmallInt(req.params.publisherId);
    if (publisherId === null) {
        return res.status(400).json({ error: 'Invalid publisher ID' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('publisherId', sql.SmallInt, publisherId);

        const result = await request.query(
            'SELECT PublisherID, Name FROM Publisher WHERE PublisherID = @publisherId'
        );

        if (result.recordset.length === 0) {
            return res.status(404).json({ error: 'Publisher not found' });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2 PRACTICE: POST a new publisher
app.post('/publishers', async (req, res) => {
    const publisherId = parseSmallInt(req.body?.publisherId);
    const name = req.body?.name;

    if (publisherId === null || !validName(name)) {
        return res.status(400).json({
            error: 'publisherId and a name of 1 to 50 characters are required'
        });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('publisherId', sql.SmallInt, publisherId);
        request.input('name', sql.VarChar(50), name.trim());

        const result = await request.query(`
            INSERT INTO Publisher (PublisherID, Name)
            OUTPUT INSERTED.PublisherID, INSERTED.Name
            VALUES (@publisherId, @name)
        `);

        res.status(201).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2 PRACTICE: PUT updates the publisher selected by the URL ID
app.put('/publishers/:publisherId', async (req, res) => {
    const publisherId = parseSmallInt(req.params.publisherId);
    const name = req.body?.name;

    if (publisherId === null) {
        return res.status(400).json({ error: 'Invalid publisher ID' });
    }
    if (!validName(name)) {
        return res.status(400).json({ error: 'A name of 1 to 50 characters is required' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('publisherId', sql.SmallInt, publisherId);
        request.input('name', sql.VarChar(50), name.trim());

        const result = await request.query(`
            UPDATE Publisher
            SET Name = @name
            OUTPUT INSERTED.PublisherID, INSERTED.Name
            WHERE PublisherID = @publisherId
        `);

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Publisher not found' });
        }

        res.status(200).json(result.recordset[0]);
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

// SESSION 2 PRACTICE: DELETE a publisher
app.delete('/publishers/:publisherId', async (req, res) => {
    const publisherId = parseSmallInt(req.params.publisherId);
    if (publisherId === null) {
        return res.status(400).json({ error: 'Invalid publisher ID' });
    }

    let connection;

    try {
        connection = await sql.connect(dbConfig);
        const request = connection.request();
        request.input('publisherId', sql.SmallInt, publisherId);

        const result = await request.query(
            'DELETE FROM Publisher WHERE PublisherID = @publisherId'
        );

        if (result.rowsAffected[0] === 0) {
            return res.status(404).json({ error: 'Publisher not found' });
        }

        res.status(204).send();
    } catch (err) {
        sendDatabaseError(res, err);
    } finally {
        await closeConnection(connection);
    }
});

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
    console.log(`Listening on port ${port}`);
});
