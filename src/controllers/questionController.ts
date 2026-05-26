import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { QuestionModel } from '../models/Question';
import { UserModel } from '../models/User';

export const QuestionController = {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, content, tags } = req.body;

      if (!title || !content) {
        res.status(400).json({ message: '标题和内容不能为空' });
        return;
      }

      const questionId = await QuestionModel.create({
        title,
        content,
        tags: JSON.stringify(tags || []),
        author_id: req.userId!,
      });

      await UserModel.updatePoints(req.userId!, -5);

      res.status(201).json({
        message: '问题发布成功',
        questionId,
      });
    } catch (error) {
      console.error('创建问题错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const sortBy = (req.query.sort as string) || 'newest';
      const tag = req.query.tag as string | undefined;
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      const { questions, total } = await QuestionModel.findAll(sortBy, tag, page, pageSize, req.userId);

      res.json({
        questions,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('获取问题列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const questionId = parseInt(req.params.id as string);
      const question = await QuestionModel.findById(questionId, req.userId);

      if (!question) {
        res.status(404).json({ message: '问题不存在' });
        return;
      }

      res.json({ question });
    } catch (error) {
      console.error('获取问题详情错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getMyQuestions(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      console.log('获取我的提问, userId:', req.userId, 'page:', page, 'pageSize:', pageSize);

      const { questions, total } = await QuestionModel.findByAuthor(req.userId!, page, pageSize);

      console.log('查询结果, questions长度:', questions.length, 'total:', total);

      res.json({
        questions,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('获取我的提问错误:', error);
      res.status(500).json({ message: '服务器错误', detail: String(error) });
    }
  },

  async search(req: AuthRequest, res: Response): Promise<void> {
    try {
      const keyword = req.query.q as string;
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      if (!keyword || keyword.trim().length === 0) {
        res.status(400).json({ message: '搜索关键词不能为空' });
        return;
      }

      const { questions, total } = await QuestionModel.search(keyword, page, pageSize, req.userId);

      res.json({
        questions,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('搜索问题错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
