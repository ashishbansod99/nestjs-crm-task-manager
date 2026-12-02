import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../auth/user.entity';
import { Customer } from '../customers/customer.entity';

export enum TaskStatus {
  TODO = 'todo',
  IN_PROGRESS = 'in-progress',
  DONE = 'done',
}

@Entity('tasks')
export class Task {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 150 })
  title!: string;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'enum', enum: TaskStatus, default: TaskStatus.TODO })
  status!: TaskStatus;

  @Column({ type: 'date' })
  dueDate!: string;

  @Column({ type: 'int' })
  assignedTo!: number;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'assignedTo' })
  assignee!: User;

  @Column({ type: 'int', nullable: true })
  customerId!: number | null;

  @ManyToOne(() => Customer, (customer) => customer.tasks, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'customerId' })
  customer?: Customer | null;
}