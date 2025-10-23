import asyncio
from datetime import datetime, timedelta
import random
import bcrypt
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.session import AsyncSessionLocal, engine
from app.db.base import Base
from app.models.user import User
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.task_execution import TaskExecution


def hash_password(password: str) -> str:
    """Hash password directly with bcrypt to avoid passlib version issues."""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')


async def create_tables():
    """Create all database tables."""
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    print("✓ Database tables created")


async def seed_users(session: AsyncSession):
    """Create test users."""
    users = [
        User(
            email="alice@example.com",
            hashed_password=hash_password("password123"),
            created_at=datetime.utcnow() - timedelta(days=90)
        ),
        User(
            email="bob@example.com",
            hashed_password=hash_password("password123"),
            created_at=datetime.utcnow() - timedelta(days=60)
        )
    ]
    
    session.add_all(users)
    await session.commit()
    
    for user in users:
        await session.refresh(user)
    
    print(f"✓ Created {len(users)} test users")
    return users


async def seed_historical_tasks(session: AsyncSession, users: list):
    """Create historical task executions for ML training."""
    priorities = list(TaskPriority)
    statuses = [TaskStatus.completed, TaskStatus.failed]
    
    task_templates = [
        "Review pull requests", "Write documentation", "Update dependencies",
        "Fix bug in authentication", "Implement new feature", "Code review",
        "Database migration", "Performance optimization", "Write unit tests",
        "Refactor legacy code", "Security audit", "Deploy to staging",
        "Client meeting preparation", "API endpoint development", "UI improvements",
        "Data analysis", "System monitoring setup", "Error handling improvement",
        "Integration testing", "Configuration updates"
    ]
    
    for user in users:
        tasks = []
        for i in range(50):
            days_ago = random.randint(1, 89)
            created_at = datetime.utcnow() - timedelta(days=days_ago)
            priority = random.choice(priorities)
            estimated_duration = random.uniform(15, 240)
            
            task = Task(
                title=f"{random.choice(task_templates)} #{i+1}",
                description=f"Historical task for user {user.email}",
                priority=priority,
                estimated_duration=estimated_duration,
                deadline=created_at + timedelta(hours=random.randint(24, 168)),
                status=random.choice(statuses),
                user_id=user.id,
                created_at=created_at,
                completed_at=created_at + timedelta(hours=random.uniform(0.5, 12))
            )
            tasks.append(task)
        
        session.add_all(tasks)
        await session.commit()
        
        for task in tasks:
            await session.refresh(task)
            
            variation = random.uniform(0.7, 1.3)
            actual_duration = task.estimated_duration * variation if task.estimated_duration else random.uniform(30, 180)
            
            started_at = task.created_at + timedelta(hours=random.uniform(0, 24))
            execution = TaskExecution(
                task_id=task.id,
                started_at=started_at,
                completed_at=task.completed_at,
                actual_duration=actual_duration,
                success=(task.status == TaskStatus.completed)
            )
            session.add(execution)
        
        await session.commit()
        print(f"✓ Created 50 historical tasks with executions for {user.email}")


async def seed_pending_tasks(session: AsyncSession, users: list):
    """Create pending tasks for testing."""
    priorities = list(TaskPriority)
    
    pending_templates = [
        "Review new feature requirements", "Update API documentation",
        "Investigate performance issue", "Design database schema",
        "Implement caching layer", "Write integration tests",
        "Optimize SQL queries", "Setup CI/CD pipeline",
        "Code refactoring", "Security vulnerability fix"
    ]
    
    for user in users:
        tasks = []
        for i in range(10):
            priority = random.choice(priorities)
            estimated_duration = random.uniform(30, 180)
            
            task = Task(
                title=f"{pending_templates[i]}",
                description=f"Pending task for {user.email}",
                priority=priority,
                estimated_duration=estimated_duration,
                deadline=datetime.utcnow() + timedelta(days=random.randint(1, 30)),
                status=TaskStatus.pending,
                user_id=user.id,
                created_at=datetime.utcnow() - timedelta(hours=random.randint(1, 72))
            )
            tasks.append(task)
        
        session.add_all(tasks)
        await session.commit()
        print(f"✓ Created 10 pending tasks for {user.email}")


async def main():
    """Run the seed script."""
    print("\n=== Task Automation API - Database Seed ===\n")
    
    await create_tables()
    
    async with AsyncSessionLocal() as session:
        users = await seed_users(session)
        await seed_historical_tasks(session, users)
        await seed_pending_tasks(session, users)
    
    print("\n=== Seed completed successfully! ===")
    print("\nTest users:")
    print("  Email: alice@example.com | Password: password123")
    print("  Email: bob@example.com   | Password: password123")
    print("\n")


if __name__ == "__main__":
    asyncio.run(main())
