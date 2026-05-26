import express from 'express';
import cors from 'cors';
import config from './config';
import authRoutes from './routes/auth';
import questionRoutes from './routes/questions';
import answerRoutes from './routes/answers';
import voteRoutes from './routes/votes';
import articleRoutes from './routes/articles';
import hotRankRoutes from './routes/hotRank';
import tagRoutes from './routes/tags';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/questions/:questionId/answers', answerRoutes);
app.use('/api/votes', voteRoutes);
app.use('/api/articles', articleRoutes);
app.use('/api/hot-rank', hotRankRoutes);
app.use('/api/tags', tagRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('未捕获的错误:', err);
  res.status(500).json({ message: '服务器内部错误' });
});

app.listen(config.port, () => {
  console.log(`服务器运行在 http://localhost:${config.port}`);
});

export default app;
