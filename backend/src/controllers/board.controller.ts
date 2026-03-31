import { Response } from "express";
import crypto from "crypto";
import Board from "../models/board.model";
import User from "../models/user.model";
import Task from "../models/task.model";
import { AuthRequest } from "../middleware/auth.middleware";

// ── Create Board ────────────────────────────────────────────
export const createBoard = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body;
    if (!name?.trim())
      return res.status(400).json({ message: "Board name is required" });

    const board = await Board.create({
      name: name.trim(),
      description: description?.trim(),
      owner: req.user!._id,
      members: [{ user: req.user!._id, role: "owner", joinedAt: new Date() }],
    });

    return res.status(201).json(board);
  } catch (error) {
    console.error("Create board error:", error);
    return res.status(500).json({ message: "Failed to create board" });
  }
};

// ── Get My Boards ───────────────────────────────────────────
export const getBoards = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    const boards = await Board.find({ "members.user": userId })
      .populate("members.user", "name email")
      .populate("owner", "name email")
      .sort({ updatedAt: -1 });

    // Attach task counts per board
    const boardsWithStats = await Promise.all(
      boards.map(async (board) => {
        const memberIds = board.members.map((m) => m.user);
        const taskCount = await Task.countDocuments({
          board: board._id,
        });
        const completedCount = await Task.countDocuments({
          board: board._id,
          status: "completed",
        });
        return {
          ...board.toObject(),
          taskCount,
          completedCount,
        };
      }),
    );

    return res.json(boardsWithStats);
  } catch (error) {
    console.error("Get boards error:", error);
    return res.status(500).json({ message: "Failed to fetch boards" });
  }
};

// ── Get Single Board ────────────────────────────────────────
export const getBoard = async (req: AuthRequest, res: Response) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    })
      .populate("members.user", "name email")
      .populate("owner", "name email");

    if (!board) return res.status(404).json({ message: "Board not found" });

    // Get board tasks
    const tasks = await Task.find({ board: board._id })
      .populate("assignedTo", "name email")
      .sort({ order: 1, createdAt: -1 });

    return res.json({ board, tasks });
  } catch (error) {
    console.error("Get board error:", error);
    return res.status(500).json({ message: "Failed to fetch board" });
  }
};

// ── Update Board ────────────────────────────────────────────
export const updateBoard = async (req: AuthRequest, res: Response) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    // Only owner/admin can update
    const member = board.members.find(
      (m) => m.user.toString() === req.user!._id.toString(),
    );
    if (!member || member.role === "member") {
      return res
        .status(403)
        .json({ message: "Not authorized to update this board" });
    }

    const { name, description } = req.body;
    if (name) board.name = name.trim();
    if (description !== undefined) board.description = description?.trim();
    await board.save();

    return res.json(board);
  } catch (error) {
    console.error("Update board error:", error);
    return res.status(500).json({ message: "Failed to update board" });
  }
};

// ── Delete Board ────────────────────────────────────────────
export const deleteBoard = async (req: AuthRequest, res: Response) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      owner: req.user!._id,
    });
    if (!board)
      return res.status(404).json({ message: "Board not found or not owner" });

    // Remove board reference from all tasks
    await Task.updateMany(
      { board: board._id },
      { $unset: { board: 1, assignedTo: 1 } },
    );
    await Board.deleteOne({ _id: board._id });

    return res.status(204).end();
  } catch (error) {
    console.error("Delete board error:", error);
    return res.status(500).json({ message: "Failed to delete board" });
  }
};

// ── Invite Member ───────────────────────────────────────────
export const inviteMember = async (req: AuthRequest, res: Response) => {
  try {
    const { email, role = "member" } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    // Check permission
    const me = board.members.find(
      (m) => m.user.toString() === req.user!._id.toString(),
    );
    if (!me || me.role === "member") {
      return res.status(403).json({ message: "Only owner/admin can invite" });
    }

    // Case-insensitive user lookup
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({
      email: {
        $regex: new RegExp(
          `^${normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
          "i",
        ),
      },
    });

    // If user exists, add directly as member (skip invite flow entirely)
    if (existingUser) {
      const alreadyMember = board.members.some(
        (m) => m.user.toString() === existingUser._id.toString(),
      );
      if (alreadyMember) {
        return res.status(400).json({ message: "User is already a member" });
      }

      // Add to members and clean up any stale invite for this email
      board.members.push({
        user: existingUser._id,
        role: role as "admin" | "member",
        joinedAt: new Date(),
      });
      board.invites = board.invites.filter(
        (inv) => inv.email.toLowerCase() !== normalizedEmail,
      );
      await board.save();

      return res.json({
        message: `${existingUser.name} added to the board!`,
        autoAdded: true,
      });
    }

    // User doesn't exist — create a pending invite
    const alreadyInvited = board.invites.some(
      (inv) => inv.email.toLowerCase() === normalizedEmail,
    );
    if (alreadyInvited) {
      return res
        .status(400)
        .json({ message: "Already invited (user has not registered yet)" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    board.invites.push({
      email: normalizedEmail,
      role: role as "admin" | "member",
      invitedAt: new Date(),
      token,
    });
    await board.save();

    return res.json({
      message: "Invite saved — user will be added when they register",
      token,
    });
  } catch (error) {
    console.error("Invite member error:", error);
    return res.status(500).json({ message: "Failed to invite member" });
  }
};

// ── Accept Invite ───────────────────────────────────────────
export const acceptInvite = async (req: AuthRequest, res: Response) => {
  try {
    const { token } = req.params;
    const board = await Board.findOne({ "invites.token": token });
    if (!board) return res.status(404).json({ message: "Invalid invite link" });

    const invite = board.invites.find((inv) => inv.token === token);
    if (!invite) return res.status(404).json({ message: "Invite not found" });

    // Check if user email matches invite (case-insensitive)
    const user = await User.findById(req.user!._id);
    if (!user || user.email.toLowerCase() !== invite.email.toLowerCase()) {
      return res
        .status(403)
        .json({ message: "This invite is for a different email" });
    }

    // Add as member
    board.members.push({
      user: req.user!._id,
      role: invite.role,
      joinedAt: new Date(),
    });
    board.invites = board.invites.filter((inv) => inv.token !== token);
    await board.save();

    return res.json({
      message: "Joined board successfully",
      boardId: board._id,
    });
  } catch (error) {
    console.error("Accept invite error:", error);
    return res.status(500).json({ message: "Failed to accept invite" });
  }
};

// ── Remove Member ───────────────────────────────────────────
export const removeMember = async (req: AuthRequest, res: Response) => {
  try {
    const { memberId } = req.params;
    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    const me = board.members.find(
      (m) => m.user.toString() === req.user!._id.toString(),
    );
    if (!me || me.role === "member") {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Can't remove the owner
    if (board.owner.toString() === memberId) {
      return res.status(400).json({ message: "Cannot remove the board owner" });
    }

    board.members = board.members.filter((m) => m.user.toString() !== memberId);
    await board.save();

    // Unassign removed member from board tasks
    await Task.updateMany(
      { board: board._id, assignedTo: memberId },
      { $unset: { assignedTo: 1 } },
    );

    return res.json({ message: "Member removed" });
  } catch (error) {
    console.error("Remove member error:", error);
    return res.status(500).json({ message: "Failed to remove member" });
  }
};

// ── Get Board Tasks ─────────────────────────────────────────
export const getBoardTasks = async (req: AuthRequest, res: Response) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    const tasks = await Task.find({ board: board._id })
      .populate("assignedTo", "name email")
      .sort({ order: 1, createdAt: -1 });

    return res.json(tasks);
  } catch (error) {
    console.error("Get board tasks error:", error);
    return res.status(500).json({ message: "Failed to fetch board tasks" });
  }
};

// ── Create Board Task ───────────────────────────────────────
export const createBoardTask = async (req: AuthRequest, res: Response) => {
  try {
    const board = await Board.findOne({
      _id: req.params.id,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    const {
      title,
      description,
      priority,
      dueDate,
      tags,
      estimatedMinutes,
      assignedTo,
      status,
    } = req.body;
    if (!title?.trim())
      return res.status(400).json({ message: "Title is required" });

    // If assigning, verify assignee is a board member
    if (assignedTo) {
      const isMember = board.members.some(
        (m) => m.user.toString() === assignedTo,
      );
      if (!isMember) {
        return res
          .status(400)
          .json({ message: "Assignee is not a board member" });
      }
    }

    const lastTask = await Task.findOne({ board: board._id })
      .sort({ order: -1 })
      .select("order");
    const nextOrder = (lastTask?.order ?? -1) + 1;

    const task = await Task.create({
      title: title.trim(),
      description,
      priority,
      dueDate,
      tags,
      estimatedMinutes,
      status: status || "pending",
      assignedTo,
      board: board._id,
      user: req.user!._id,
      order: nextOrder,
    });

    const populated = await Task.findById(task._id).populate(
      "assignedTo",
      "name email",
    );
    return res.status(201).json(populated);
  } catch (error) {
    console.error("Create board task error:", error);
    return res.status(500).json({ message: "Failed to create task" });
  }
};

// ── Assign Task ─────────────────────────────────────────────
export const assignTask = async (req: AuthRequest, res: Response) => {
  try {
    const { taskId } = req.params;
    const { assignedTo } = req.body;

    const task = await Task.findById(taskId);
    if (!task || !task.board)
      return res.status(404).json({ message: "Task not found" });

    const board = await Board.findOne({
      _id: task.board,
      "members.user": req.user!._id,
    });
    if (!board) return res.status(404).json({ message: "Board not found" });

    if (assignedTo) {
      const isMember = board.members.some(
        (m) => m.user.toString() === assignedTo,
      );
      if (!isMember) {
        return res.status(400).json({ message: "User is not a board member" });
      }
    }

    task.assignedTo = assignedTo || undefined;
    await task.save();

    const populated = await Task.findById(task._id).populate(
      "assignedTo",
      "name email",
    );
    return res.json(populated);
  } catch (error) {
    console.error("Assign task error:", error);
    return res.status(500).json({ message: "Failed to assign task" });
  }
};
