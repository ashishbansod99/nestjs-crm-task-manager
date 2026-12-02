import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { Task } from '../tasks/task.entity';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 100 })
  name!: string;

  @Column({ length: 254 })
  email!: string;

  @Column({ length: 150 })
  company!: string;

  @Column({ length: 30 })
  contact!: string;

  @OneToMany(() => Task, (task) => task.customer)
  tasks!: Task[];
}