import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { ArticleModel } from '../models/Article';
import { UserModel } from '../models/User';

export const ArticleController = {
  async create(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { title, content, summary, tags, is_published } = req.body;

      if (!title || !content) {
        res.status(400).json({ message: '标题和内容不能为空' });
        return;
      }

      const articleId = await ArticleModel.create({
        title,
        content,
        summary: summary || content.slice(0, 200),
        tags: JSON.stringify(tags || []),
        author_id: req.userId!,
        is_published: is_published ?? true,
      });

      await UserModel.updatePoints(req.userId!, 10);

      res.status(201).json({
        message: '文章发布成功',
        articleId,
      });
    } catch (error: any) {
      console.error('创建文章错误:', error);
      console.error('错误详情:', error.message, error.sql, error.sqlMessage);
      res.status(500).json({ message: '服务器错误', detail: error.message, sqlMessage: error.sqlMessage });
    }
  },

  async getAll(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      const { articles, total } = await ArticleModel.findAll(page, pageSize, req.userId);

      res.json({
        articles,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('获取文章列表错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getById(req: AuthRequest, res: Response): Promise<void> {
    try {
      const articleId = parseInt(req.params.id as string);
      const article = await ArticleModel.findById(articleId, req.userId);

      if (!article) {
        res.status(404).json({ message: '文章不存在' });
        return;
      }

      res.json({ article });
    } catch (error) {
      console.error('获取文章详情错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async getMyArticles(req: AuthRequest, res: Response): Promise<void> {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;

      const { articles, total } = await ArticleModel.findByAuthor(req.userId!, page, pageSize);

      res.json({
        articles,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('获取我的文章错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async update(req: AuthRequest, res: Response): Promise<void> {
    try {
      const articleId = parseInt(req.params.id as string);
      const article = await ArticleModel.findById(articleId);

      if (!article) {
        res.status(404).json({ message: '文章不存在' });
        return;
      }

      if (article.author_id !== req.userId) {
        res.status(403).json({ message: '只能编辑自己的文章' });
        return;
      }

      const { title, content, summary, tags, is_published } = req.body;
      await ArticleModel.update(articleId, {
        title,
        content,
        summary,
        tags: tags ? JSON.stringify(tags) : undefined,
        is_published,
      });

      res.json({ message: '文章更新成功' });
    } catch (error) {
      console.error('更新文章错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async delete(req: AuthRequest, res: Response): Promise<void> {
    try {
      const articleId = parseInt(req.params.id as string);
      const article = await ArticleModel.findById(articleId);

      if (!article) {
        res.status(404).json({ message: '文章不存在' });
        return;
      }

      if (article.author_id !== req.userId) {
        res.status(403).json({ message: '只能删除自己的文章' });
        return;
      }

      await ArticleModel.delete(articleId);
      res.json({ message: '文章删除成功' });
    } catch (error) {
      console.error('删除文章错误:', error);
      res.status(500).json({ message: '服务器错误' });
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

      const { articles, total } = await ArticleModel.search(keyword, page, pageSize);

      res.json({
        articles,
        pagination: {
          page,
          pageSize,
          total,
          totalPages: Math.ceil(total / pageSize),
        },
      });
    } catch (error) {
      console.error('搜索文章错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
