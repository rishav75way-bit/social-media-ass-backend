import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

import routes from './routes';

const app = express();


app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/uploads', express.static(path.join(__dirname, '../uploads')));


app.use('/api', routes);


app.get('/', (req, res) => {
    res.json({ message: 'Welcome to the Social Media API' });
});


app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    const message = err instanceof Error ? err.message : 'Internal server error';
    const stack = err instanceof Error ? err.stack : undefined;
    res.status(statusCode).json({
        message,
        stack: process.env.NODE_ENV === 'production' ? null : stack ?? null,
    });
});

export default app;
