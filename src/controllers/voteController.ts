import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { VoteModel } from '../models/Vote';
import { QuestionModel } from '../models/Question';
import { AnswerModel } from '../models/Answer';
import { ArticleModel } from '../models/Article';
import { UserModel } from '../models/User';

export const VoteController = {
  async toggle(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { targetType, targetId } = req.body;

      if (!targetType || !targetId) {
        res.status(400).json({ message: '目标类型和目标ID不能为空' });
        return;
      }

      if (!['question', 'answer', 'article'].includes(targetType)) {
        res.status(400).json({ message: '无效的目标类型' });
        return;
      }

      const exists = await VoteModel.exists(req.userId!, targetType, targetId);

      if (exists) {
        await VoteModel.delete(req.userId!, targetType, targetId);

        if (targetType === 'question') {
          await QuestionModel.decrementVotes(targetId);
        } else if (targetType === 'answer') {
          await AnswerModel.decrementVotes(targetId);
        } else if (targetType === 'article') {
          await ArticleModel.decrementVotes(targetId);
        }

        res.json({ message: '取消点赞成功', voted: false });
      } else {
        await VoteModel.create({
          user_id: req.userId!,
          target_type: targetType,
          target_id: targetId,
        });

        if (targetType === 'question') {
          await QuestionModel.incrementVotes(targetId);
          const question = await QuestionModel.findById(targetId);
          if (question && question.author_id !== req.userId) {
            await UserModel.updatePoints(question.author_id, 5);
          }
        } else if (targetType === 'answer') {
          await AnswerModel.incrementVotes(targetId);
          const answer = await AnswerModel.findById(targetId);
          if (answer && answer.author_id !== req.userId) {
            await UserModel.updatePoints(answer.author_id, 10);
          }
        } else if (targetType === 'article') {
          await ArticleModel.incrementVotes(targetId);
          const article = await ArticleModel.findById(targetId);
          if (article && article.author_id !== req.userId) {
            await UserModel.updatePoints(article.author_id, 10);
          }
        }

        res.json({ message: '点赞成功', voted: true });
      }
    } catch (error) {
      console.error('点赞操作错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },

  async checkStatus(req: AuthRequest, res: Response): Promise<void> {
    try {
      const { targetType, targetIds } = req.body;

      if (!targetType || !targetIds || !Array.isArray(targetIds)) {
        res.status(400).json({ message: 'targetType 和 targetIds 不能为空' });
        return;
      }

      if (!['question', 'answer', 'article'].includes(targetType)) {
        res.status(400).json({ message: '无效的目标类型' });
        return;
      }

      const votedIds = await VoteModel.findByUserAndTargets(req.userId!, targetType, targetIds);

      const status: Record<number, boolean> = {};
      for (const id of targetIds) {
        status[id] = votedIds.includes(id);
      }

      res.json({ status });
    } catch (error) {
      console.error('查询点赞状态错误:', error);
      res.status(500).json({ message: '服务器错误' });
    }
  },
};
