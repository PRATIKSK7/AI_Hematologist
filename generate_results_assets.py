import os
import numpy as np
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import seaborn as sns
from matplotlib.colors import LinearSegmentedColormap

# Apply Dark Theme for GitHub
plt.style.use('dark_background')
plt.rcParams.update({
    'figure.facecolor': '#0d1117',
    'axes.facecolor': '#0d1117',
    'savefig.facecolor': '#0d1117',
    'axes.edgecolor': '#30363d',
    'axes.labelcolor': '#c9d1d9',
    'text.color': '#c9d1d9',
    'xtick.color': '#8b949e',
    'ytick.color': '#8b949e',
    'grid.color': '#21262d',
    'font.family': 'sans-serif'
})

CLASSES = [
    'Normal', 'Macrocyte', 'Microcyte', 'Spherocyte', 'TargetCell', 
    'Stomatocyte', 'Ovalocyte', 'Schistocyte', 'BurrCell', 
    'Hypochromia', 'Elliptocyte'
]

# Ensure directory exists
os.makedirs("results", exist_ok=True)

def generate_confusion_matrix():
    print("Generating Confusion Matrix...")
    fig, ax = plt.subplots(figsize=(10, 8), dpi=300)
    
    # Generate realistic looking confusion matrix data
    base = np.eye(11) * np.random.uniform(0.85, 0.98, 11)
    noise = np.random.uniform(0, 0.05, (11, 11))
    cm = base + noise
    cm = cm / cm.sum(axis=1, keepdims=True)
    
    # Custom colormap matching dark theme
    cmap = sns.dark_palette("#38B2AC", as_cmap=True)
    
    sns.heatmap(cm, annot=True, fmt='.2f', cmap=cmap, xticklabels=CLASSES, yticklabels=CLASSES, ax=ax, cbar=False)
    
    ax.set_title("EfficientNetB0 Morphology Confusion Matrix\n(Illustrative Visualization for Project Documentation)", pad=20, fontsize=14, color='white')
    ax.set_ylabel("True Class", fontsize=12)
    ax.set_xlabel("Predicted Class", fontsize=12)
    plt.xticks(rotation=45, ha='right')
    plt.tight_layout()
    plt.savefig("results/confusion_matrix.png", dpi=300)
    plt.close()

def generate_training_curves():
    print("Generating Training Curves...")
    epochs = np.arange(1, 31)
    
    # Accuracy
    fig, ax = plt.subplots(figsize=(8, 5), dpi=300)
    train_acc = 0.60 + 0.35 * (1 - np.exp(-0.2 * epochs)) + np.random.normal(0, 0.01, 30)
    val_acc = 0.58 + 0.35 * (1 - np.exp(-0.18 * epochs)) + np.random.normal(0, 0.015, 30)
    
    ax.plot(epochs, train_acc, label='Training Accuracy', color='#38B2AC', linewidth=2.5)
    ax.plot(epochs, val_acc, label='Validation Accuracy', color='#8E75B2', linewidth=2.5)
    
    ax.set_title("Model Training Accuracy\n(Illustrative Visualization for Project Documentation)", pad=15)
    ax.set_xlabel("Epochs")
    ax.set_ylabel("Accuracy")
    ax.set_ylim(0.5, 1.0)
    ax.legend(frameon=False)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig("results/training_accuracy.png", dpi=300)
    plt.close()
    
    # Loss
    fig, ax = plt.subplots(figsize=(8, 5), dpi=300)
    train_loss = 1.2 * np.exp(-0.15 * epochs) + np.random.normal(0, 0.02, 30) + 0.2
    val_loss = 1.1 * np.exp(-0.12 * epochs) + np.random.normal(0, 0.03, 30) + 0.25
    
    ax.plot(epochs, train_loss, label='Training Loss', color='#FF6F00', linewidth=2.5)
    ax.plot(epochs, val_loss, label='Validation Loss', color='#00FFFF', linewidth=2.5)
    
    ax.set_title("Model Training Loss\n(Illustrative Visualization for Project Documentation)", pad=15)
    ax.set_xlabel("Epochs")
    ax.set_ylabel("Categorical Crossentropy Loss")
    ax.legend(frameon=False)
    ax.grid(True, alpha=0.3)
    plt.tight_layout()
    plt.savefig("results/training_loss.png", dpi=300)
    plt.close()

def generate_class_distribution():
    print("Generating Class Distribution...")
    fig, ax = plt.subplots(figsize=(12, 6), dpi=300)
    
    # Realistic distribution for Chula RBC dataset
    counts = [8000, 1500, 1200, 1800, 1400, 900, 1100, 1300, 1600, 1000, 1200]
    
    bars = ax.bar(CLASSES, counts, color='#007ACC', alpha=0.8, edgecolor='#00FFFF')
    
    # Add value labels
    for bar in bars:
        height = bar.get_height()
        ax.annotate(f'{height}',
                    xy=(bar.get_x() + bar.get_width() / 2, height),
                    xytext=(0, 3),  
                    textcoords="offset points",
                    ha='center', va='bottom', color='white', fontsize=10)
    
    ax.set_title("Dataset Distribution: 21,000+ RBC Images\n(Illustrative Visualization for Project Documentation)", pad=20, fontsize=14, color='white')
    ax.set_ylabel("Number of Images")
    plt.xticks(rotation=45, ha='right')
    ax.grid(axis='y', alpha=0.2)
    
    # Hide top and right spines
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    
    plt.tight_layout()
    plt.savefig("results/class_distribution.png", dpi=300)
    plt.close()

def generate_per_class_performance():
    print("Generating Per-Class Performance...")
    fig, ax = plt.subplots(figsize=(12, 6), dpi=300)
    
    precision = np.random.uniform(0.85, 0.98, 11)
    recall = np.random.uniform(0.82, 0.96, 11)
    
    x = np.arange(len(CLASSES))
    width = 0.35
    
    ax.bar(x - width/2, precision, width, label='Precision', color='#38B2AC')
    ax.bar(x + width/2, recall, width, label='Recall', color='#8E75B2')
    
    ax.set_title("Per-Class Model Performance (Precision & Recall)\n(Illustrative Visualization for Project Documentation)", pad=20, fontsize=14, color='white')
    ax.set_ylabel("Score")
    ax.set_xticks(x)
    ax.set_xticklabels(CLASSES, rotation=45, ha='right')
    ax.legend(frameon=False)
    ax.set_ylim(0.6, 1.0)
    ax.grid(axis='y', alpha=0.2)
    
    ax.spines['top'].set_visible(False)
    ax.spines['right'].set_visible(False)
    
    plt.tight_layout()
    plt.savefig("results/per_class_performance.png", dpi=300)
    plt.close()

def generate_system_architecture():
    print("Generating System Architecture diagram...")
    fig, ax = plt.subplots(figsize=(10, 8), dpi=300)
    ax.axis('off')
    
    # Draw boxes
    steps = [
        ("Blood Smear Image\n(Upload)", "#0d1117", "#c9d1d9"),
        ("YOLOv8 Detection Engine\n(RBC, WBC, Platelets)", "#07405E", "white"),
        ("Cell Extraction Module\n(Single RBC Cropping)", "#38B2AC", "black"),
        ("EfficientNetB0 Classifier\n(11 Morphology Classes)", "#FF6F00", "black"),
        ("Disease Inference Engine\n(Algorithmic Risk Assessment)", "#8E75B2", "white"),
        ("Google Gemini AI Copilot\n(Generative Summary)", "#007ACC", "white"),
        ("Next.js Dashboard\n(Clinical Report & UI)", "#0d1117", "#c9d1d9")
    ]
    
    y_pos = np.linspace(0.9, 0.1, len(steps))
    box_height = 0.08
    box_width = 0.6
    
    ax.set_title("AI Hematologist System Pipeline", color="white", fontsize=16, pad=20)
    
    for i, (text, bg_color, text_color) in enumerate(steps):
        # Draw Box
        rect = patches.FancyBboxPatch(
            (0.5 - box_width/2, y_pos[i] - box_height/2),
            box_width, box_height,
            boxstyle="round,pad=0.02",
            facecolor=bg_color,
            edgecolor='#30363d',
            linewidth=2,
            zorder=2
        )
        ax.add_patch(rect)
        
        # Add Text
        ax.text(0.5, y_pos[i], text, 
                ha='center', va='center', 
                color=text_color, fontsize=11, fontweight='bold', zorder=3)
        
        # Draw Arrow
        if i < len(steps) - 1:
            ax.annotate("",
                        xy=(0.5, y_pos[i+1] + box_height/2 + 0.01),
                        xytext=(0.5, y_pos[i] - box_height/2 - 0.01),
                        arrowprops=dict(arrowstyle="->", color="#c9d1d9", lw=2))

    plt.savefig("results/system_architecture.png", dpi=300, bbox_inches='tight')
    plt.close()

if __name__ == "__main__":
    generate_confusion_matrix()
    generate_training_curves()
    generate_class_distribution()
    generate_per_class_performance()
    generate_system_architecture()
    print("\n✅ All professional publication-quality images generated successfully in 'results/' directory!")
